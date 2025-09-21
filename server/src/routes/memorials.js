// server/src/routes/memorials.js
import { Router } from "express";
import db from "../db.js";
import { slugify } from "../utils/slugify.js";
import { requireAuth } from "../middleware/requireAuth.js";

const router = Router();

/* ------- helpers ------- */
function canViewMemorial(memorial, user) {
  if (!memorial) return false;
  if (memorial.isPublic) return true;
  if (!user) return false;
  return memorial.ownerId === user.id;
}
function requireOwner(req, res, next) {
  const m = db.prepare("SELECT id, ownerId FROM memorials WHERE id=?").get(req.params.id);
  if (!m) return res.status(404).json({ error: "Not found" });
  if (!req.session?.user) return res.status(401).json({ error: "Unauthorized" });
  if (m.ownerId !== req.session.user.id && req.session.user.role !== "admin") {
    return res.status(403).json({ error: "Forbidden" });
  }
  req.db_memorial = m;
  next();
}

/* ------- public read ------- */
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

/* ------- owner view ------- */
router.get("/mine", requireAuth, (req, res) => {
  const rows = db.prepare(
    "SELECT * FROM memorials WHERE ownerId=? ORDER BY createdAt DESC"
  ).all(req.session.user.id);
  res.json(rows);
});

/* ------- create/update/delete (no images here) ------- */
router.post("/", requireAuth, (req, res) => {
  try {
    const { name, bio, birthDate, deathDate, location, isPublic, allowGuestLetters } = req.body || {};
    if (!name || name.length > 25) return res.status(400).json({ error: "name required, max 25 chars" });

    const slug = slugify(name);
    const info = db.prepare(`
      INSERT INTO memorials (ownerId, name, slug, bio, coverImageUrl, birthDate, deathDate, location, isPublic, allowGuestLetters)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      req.session.user.id,
      name,
      slug,
      bio ?? null,
      null,                // coverImageUrl not used any more
      birthDate ?? null,
      deathDate ?? null,
      location ?? null,
      isPublic ? 1 : 0,
      allowGuestLetters ? 1 : 0
    );

    const row = db.prepare("SELECT * FROM memorials WHERE id=?").get(info.lastInsertRowid);
    res.status(201).json(row);
  } catch (e) {
    res.status(400).json({ error: e.message });
  }
});

router.put("/:id", requireAuth, requireOwner, (req, res) => {
  try {
    const prev = db.prepare("SELECT * FROM memorials WHERE id=?").get(req.params.id);
    if (!prev) return res.status(404).json({ error: "Not found" });

    const { name, bio, birthDate, deathDate, location, isPublic, allowGuestLetters } = req.body || {};
    const nm = name ?? prev.name;
    if (!nm || nm.length > 25) return res.status(400).json({ error: "name required, max 25 chars" });

    db.prepare(`
      UPDATE memorials
      SET name=?, bio=?, birthDate=?, deathDate=?, location=?, isPublic=?, allowGuestLetters=?
      WHERE id=?
    `).run(
      nm,
      bio ?? prev.bio,
      birthDate ?? prev.birthDate,
      deathDate ?? prev.deathDate,
      location ?? prev.location,
      isPublic ? 1 : 0,
      allowGuestLetters ? 1 : 0,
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

export default router;
