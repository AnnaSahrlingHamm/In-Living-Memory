// server/src/routes/memorials.js
import { Router } from "express";
import db from "../db.js";
import { slugify } from "../utils/slugify.js";
import { requireAuth } from "../middleware/requireAuth.js";

const router = Router();

/* ---------- Hjälpare ---------- */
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

function makeUniqueSlug(base) {
  let candidate = base;
  let i = 2;
  while (db.prepare("SELECT 1 FROM memorials WHERE slug=?").get(candidate)) {
    candidate = `${base}-${i++}`;
  }
  return candidate;
}

/* ---------- Publika läs-endpoints ---------- */

router.get("/", (req, res) => {
  const { q } = req.query;
  let sql = `SELECT * FROM memorials WHERE isPublic=1`;
  const params = [];
  if (q) { sql += ` AND name LIKE ?`; params.push(`%${q}%`); }
  sql += ` ORDER BY createdAt DESC`;
  const rows = db.prepare(sql).all(...params);
  res.json(rows);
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
        SELECT m.*
        FROM memorials m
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

/* ---------- Skapa / Uppdatera / Ta bort ---------- */

router.post("/", requireAuth, (req, res) => {
  try {
    const {
      name,
      bio,
      birthDate,
      deathDate,
      location,
      isPublic,
      allowGuestLetters
    } = req.body || {};

    const nm = (name || "").trim();
    if (!nm || nm.length > 25) {
      return res.status(400).json({ error: "name required, max 25 chars" });
    }

    const baseSlug = slugify(nm);
    const slug = makeUniqueSlug(baseSlug);

    const info = db.prepare(`
      INSERT INTO memorials
        (ownerId, name, slug, bio, birthDate, deathDate, location, isPublic, allowGuestLetters)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      req.session.user.id,
      nm,
      slug,
      bio ?? null,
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

    const {
      name,
      bio,
      birthDate,
      deathDate,
      location,
      isPublic,
      allowGuestLetters,
    } = req.body || {};

    const nm = (name ?? prev.name)?.trim();
    if (!nm || nm.length > 25) {
      return res.status(400).json({ error: "name required, max 25 chars" });
    }

    let newSlug = prev.slug;
    if (nm !== prev.name) {
      const baseSlug = slugify(nm);
      newSlug = makeUniqueSlug(baseSlug);
    }

    db.prepare(`
      UPDATE memorials
      SET name=?, slug=?, bio=?, birthDate=?, deathDate=?, location=?, isPublic=?, allowGuestLetters=?
      WHERE id=?
    `).run(
      nm,
      newSlug,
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
