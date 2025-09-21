// server/src/routes/memorials.js
import { Router } from "express";
import db from "../db.js";
import multer from "multer";
import { slugify } from "../utils/slugify.js";
import { requireAuth } from "../middleware/requireAuth.js";
import { saveMemorialVariants } from "../utils/imageVariants.js";

const router = Router();

/* ---------------- Multer (minne) ---------------- */
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 8 * 1024 * 1024 }, // 8MB
  fileFilter: (_, file, cb) => {
    const ok = /^image\/(jpe?g|png|webp|gif)$/i.test(file.mimetype);
    cb(ok ? null : new Error("Only image uploads are allowed"), ok);
  },
});

/* ---------------- Hjälpare ---------------- */
function canViewMemorial(memorial, user) {
  if (!memorial) return false;
  if (memorial.isPublic) return true;
  if (!user) return false;
  if (memorial.ownerId === user.id) return true;
  return false;
}
function requireOwner(req, res, next) {
  const m = db.prepare("SELECT id, ownerId FROM memorials WHERE id=?").get(req.params.id);
  if (!m) return res.status(404).json({ error: "Not found" });
  if (!req.session?.user) return res.status(401).json({ error: "Unauthorized" });
  if (m.ownerId !== req.session.user.id && req.session.user.role !== "admin") {
    return res.status(403).json({ error: "Forbidden" });
  }
  // spara memorial i request så vi slipper slå upp igen
  req.db_memorial = m;
  next();
}

/* ---------- Publika läs-endpoints ---------- */
router.get("/", (req, res) => {
  const { q } = req.query;
  let sql = `SELECT * FROM memorials WHERE isPublic=1`;
  const params = [];
  if (q) { sql += ` AND name LIKE ?`; params.push(`%${q}%`); }
  sql += ` ORDER BY createdAt DESC`;
  res.json(db.prepare(sql).all(...params));
});

router.get("/slug/:slug", (req, res) => {
  const memorial = db.prepare("SELECT * FROM memorials WHERE slug=?").get(req.params.slug);
  if (!memorial) return res.status(404).json({ error: "Not found" });

  const viewer = req.session?.user || null;
  if (!canViewMemorial(memorial, viewer)) {
    return res.status(403).json({ error: "Private memorial" });
  }

  const related = memorial.isPublic
    ? db.prepare(`
        SELECT m.* FROM memorials m
        WHERE m.isPublic=1 AND m.id!=?
        ORDER BY m.createdAt DESC
        LIMIT 3
      `).all(memorial.id)
    : [];

  res.json({ memorial, related });
});

/* ---------- Ägarens vy ---------- */
router.get("/mine", requireAuth, (req, res) => {
  const rows = db.prepare(
    "SELECT * FROM memorials WHERE ownerId=? ORDER BY createdAt DESC"
  ).all(req.session.user.id);
  res.json(rows);
});

/* ---------- Skapa / Uppdatera / Ta bort memorial ---------- */
router.post("/", requireAuth, upload.single("coverImage"), async (req, res) => {
  try {
    const { name, bio, birthDate, deathDate, location } = req.body || {};
    if (!name || name.length > 25) {
      return res.status(400).json({ error: "name required, max 25 chars" });
    }

    let coverImageUrl = null;
    if (req.file?.buffer) {
      const variants = await saveMemorialVariants(req.file.buffer);
      coverImageUrl = variants.hero;
    }

    const slug = slugify(name);
    const ownerId = req.session.user.id;
    const isPublic = req.body.isPublic ? 1 : 0;
    const allowGuestLetters = req.body.allowGuestLetters ? 1 : 0;

    const info = db.prepare(`
      INSERT INTO memorials
        (name, slug, bio, coverImageUrl, birthDate, deathDate, location, ownerId, isPublic, allowGuestLetters)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      name,
      slug,
      bio ?? null,
      coverImageUrl,
      birthDate ?? null,
      deathDate ?? null,
      location ?? null,
      ownerId,
      isPublic,
      allowGuestLetters
    );

    const row = db.prepare("SELECT * FROM memorials WHERE id=?").get(info.lastInsertRowid);
    res.status(201).json(row);
  } catch (e) {
    res.status(400).json({ error: e.message });
  }
});

router.put("/:id", requireAuth, requireOwner, upload.single("coverImage"), async (req, res) => {
  try {
    const prev = db.prepare("SELECT * FROM memorials WHERE id=?").get(req.params.id);
    if (!prev) return res.status(404).json({ error: "Not found" });

    const { name, bio, birthDate, deathDate, location } = req.body || {};
    const nm = name ?? prev.name;
    if (!nm || nm.length > 25) {
      return res.status(400).json({ error: "name required, max 25 chars" });
    }

    let coverImageUrl = prev.coverImageUrl;
    if (req.file?.buffer) {
      const variants = await saveMemorialVariants(req.file.buffer);
      coverImageUrl = variants.hero;
    }

    db.prepare(`
      UPDATE memorials
      SET name=?, bio=?, birthDate=?, deathDate=?, location=?, coverImageUrl=?
      WHERE id=?
    `).run(
      nm,
      bio ?? prev.bio,
      birthDate ?? prev.birthDate,
      deathDate ?? prev.deathDate,
      location ?? prev.location,
      coverImageUrl,
      req.params.id
    );

    const row = db.prepare("SELECT * FROM memorials WHERE id=?").get(req.params.id);
    res.json(row);
  } catch (e) {
    res.status(400).json({ error: e.message });
  }
});

router.delete("/:id", requireAuth, requireOwner, (req, res) => {
  const info = db.prepare("DELETE FROM memorials WHERE id=?").run(req.params.id);
  if (info.changes === 0) return res.status(404).json({ error: "Not found" });
  res.json({ ok: true });
});

/* ---------- Galleri-bilder ---------- */
router.post("/:id/images", requireAuth, requireOwner, upload.single("image"), async (req, res) => {
  try {
    if (!req.file?.buffer) return res.status(400).json({ error: "Missing image" });
    const variants = await saveMemorialVariants(req.file.buffer);

    const info = db.prepare(`
      INSERT INTO memorial_images (memorialId, imageUrl, caption, sortOrder)
      VALUES (?, ?, ?, ?)
    `).run(
      req.params.id,
      variants.large,
      req.body.caption ?? null,
      Number(req.body.sortOrder ?? 0)
    );

    const row = db.prepare("SELECT * FROM memorial_images WHERE id=?").get(info.lastInsertRowid);
    res.status(201).json(row);
  } catch (e) {
    res.status(400).json({ error: e.message });
  }
});

router.get("/:id/images", (req, res) => {
  const rows = db.prepare(
    "SELECT * FROM memorial_images WHERE memorialId=? ORDER BY sortOrder ASC, createdAt DESC"
  ).all(req.params.id);
  res.json(rows);
});

/* ---------- Ny: DELETE enskild bild ---------- */
router.delete("/:id/images/:imageId", requireAuth, requireOwner, (req, res) => {
  const info = db.prepare(
    "DELETE FROM memorial_images WHERE id=? AND memorialId=?"
  ).run(req.params.imageId, req.params.id);

  if (info.changes === 0) return res.status(404).json({ error: "Not found" });
  res.json({ ok: true });
});

export default router;
