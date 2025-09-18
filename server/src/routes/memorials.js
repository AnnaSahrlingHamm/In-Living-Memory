import { Router } from "express";
import db from "../db.js";
import multer from "multer";
import path from "path";
import { nanoid } from "nanoid";
import { slugify } from "../utils/slugify.js";
import { requireAuth } from "../middleware/requireAuth.js";

const router = Router();

// Multer för omslagsbild
const storage = multer.diskStorage({
  destination: (_, __, cb) => cb(null, "server/public/images/memorials"),
  filename: (_, file, cb) => cb(null, `${nanoid(8)}${path.extname(file.originalname)}`)
});
const upload = multer({ storage });

// Hjälpare
function canViewMemorial(memorial, user) {
  if (!memorial) return false;
  if (memorial.isPublic) return true;
  if (!user) return false;
  if (memorial.ownerId === user.id) return true;
  return false; // framtida: kollaboratörer
}
function requireOwner(req, res, next) {
  const m = db.prepare("SELECT id, ownerId FROM memorials WHERE id=?").get(req.params.id);
  if (!m) return res.status(404).json({ error: "Not found" });
  if (!req.session?.user) return res.status(401).json({ error: "Unauthorized" });
  if (m.ownerId !== req.session.user.id && req.session.user.role !== "admin") {
    return res.status(403).json({ error: "Forbidden" });
  }
  next();
}

/* ---------- Publika läs-endpoints ---------- */

// GET /api/memorials?q=...   (visa bara offentliga i global lista/sök)
router.get("/", (req, res) => {
  const { q } = req.query;
  let sql = `SELECT * FROM memorials WHERE isPublic=1`;
  const params = [];
  if (q) { sql += ` AND name LIKE ?`; params.push(`%${q}%`); }
  sql += ` ORDER BY createdAt DESC`;
  res.json(db.prepare(sql).all(...params));
});

// GET /api/memorials/slug/:slug   (visa om public eller ägare)
// GET /api/memorials/slug/:slug  (public-if-public, else owner only)
router.get("/slug/:slug", (req, res) => {
  const memorial = db.prepare("SELECT * FROM memorials WHERE slug=?").get(req.params.slug);
  if (!memorial) return res.status(404).json({ error: "Not found" });
  const viewer = req.session?.user || null;
  if (!canViewMemorial(memorial, viewer)) return res.status(403).json({ error: "Private memorial" });

  const related = memorial.isPublic
    ? db.prepare(`
        SELECT m.* FROM memorials m
        WHERE m.isPublic=1 AND m.id!=? ORDER BY m.createdAt DESC LIMIT 3
      `).all(memorial.id)
    : []; // skip related for private (or compute owner’s related if you like)

  res.json({ memorial, related });
});

/* ---------- Ägarens vy ---------- */

// GET /api/memorials/mine    (kräver login)
router.get("/mine", requireAuth, (req, res) => {
  const rows = db.prepare(
    "SELECT * FROM memorials WHERE ownerId=? ORDER BY createdAt DESC"
  ).all(req.session.user.id);
  res.json(rows);
});

/* ---------- Skapa/Uppdatera/Ta bort (skyddat) ---------- */

// POST /api/memorials
router.post("/", requireAuth, upload.single("coverImage"), (req, res) => {
  const { name, bio, birthDate, deathDate, location, categoryIds } = req.body || {};
  if (!name || name.length > 25) return res.status(400).json({ error: "name required, max 25" });

  const coverImageUrl = req.file ? `/images/memorials/${req.file.filename}` : null;
  const slug = slugify(name);
  const ownerId = req.session.user.id;
  const isPublic = req.body.isPublic ? 1 : 0;
  const allowGuestLetters = req.body.allowGuestLetters ? 1 : 0;

  const insert = db.prepare(`
    INSERT INTO memorials (name, slug, bio, coverImageUrl, birthDate, deathDate, location, ownerId, isPublic, allowGuestLetters)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  try {
    const info = insert.run(name, slug, bio ?? null, coverImageUrl, birthDate ?? null, deathDate ?? null, location ?? null, ownerId, isPublic, allowGuestLetters);
    const id = info.lastInsertRowid;

    // (Valfritt) koppla kategorier
    let ids = [];
    try { ids = JSON.parse(req.body.categoryIds || "[]"); } catch {}
    if (ids.length) {
      const link = db.prepare(`INSERT OR IGNORE INTO memorial_categories (memorialId, categoryId) VALUES (?, ?)`);
      ids.forEach(cid => link.run(id, Number(cid)));
    }

    const row = db.prepare("SELECT * FROM memorials WHERE id = ?").get(id);
    res.status(201).json(row);
  } catch (e) {
    res.status(400).json({ error: e.message });
  }
});

// PATCH /api/memorials/:id/privacy  { isPublic, allowGuestLetters }
router.patch("/:id/privacy", requireAuth, requireOwner, (req, res) => {
  const { isPublic, allowGuestLetters } = req.body || {};
  db.prepare("UPDATE memorials SET isPublic=?, allowGuestLetters=? WHERE id=?")
    .run(isPublic ? 1 : 0, allowGuestLetters ? 1 : 0, req.params.id);
  const row = db.prepare("SELECT * FROM memorials WHERE id = ?").get(req.params.id);
  res.json(row);
});

// PUT /api/memorials/:id
router.put("/:id", requireAuth, requireOwner, upload.single("coverImage"), (req, res) => {
  const prev = db.prepare("SELECT * FROM memorials WHERE id = ?").get(req.params.id);
  if (!prev) return res.status(404).json({ error: "Not found" });

  const { name, bio, birthDate, deathDate, location } = req.body || {};
  const img = req.file ? `/images/memorials/${req.file.filename}` : prev.coverImageUrl;
  const nm  = name ?? prev.name;
  if (!nm || nm.length > 25) return res.status(400).json({ error: "name required, max 25" });

  db.prepare(`
    UPDATE memorials
    SET name=?, bio=?, birthDate=?, deathDate=?, location=?, coverImageUrl=?
    WHERE id=?
  `).run(nm, bio ?? prev.bio, birthDate ?? prev.birthDate, deathDate ?? prev.deathDate, location ?? prev.location, img, req.params.id);

  const row = db.prepare("SELECT * FROM memorials WHERE id = ?").get(req.params.id);
  res.json(row);
});

// DELETE /api/memorials/:id
router.delete("/:id", requireAuth, requireOwner, (req, res) => {
  const info = db.prepare("DELETE FROM memorials WHERE id = ?").run(req.params.id);
  if (info.changes === 0) return res.status(404).json({ error: "Not found" });
  res.json({ ok: true });
});

export default router;
