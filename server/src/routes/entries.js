import { Router } from "express";
import db from "../db.js";

const router = Router();

// Hjälpare för att avgöra visningsrätt
function canViewMemorial(memorial, user) {
  if (!memorial) return false;
  if (memorial.isPublic) return true;
  if (!user) return false;
  if (memorial.ownerId === user.id) return true;
  // framtida: kollaboratörer
  return false;
}

// GET /api/memorials/:id/entries  (respekterar privat/offentligt)
router.get("/:id/entries", (req, res) => {
  const memorial = db.prepare("SELECT * FROM memorials WHERE id=?").get(req.params.id);
  if (!memorial) return res.status(404).json({ error: "Not found" });

  const viewer = req.session?.user || null;
  if (!canViewMemorial(memorial, viewer)) {
    return res.status(403).json({ error: "Private memorial" });
  }

  const rows = db.prepare(
    "SELECT id, title, body, createdAt FROM entries WHERE memorialId = ? ORDER BY createdAt DESC"
  ).all(req.params.id);
  res.json(rows);
});

// POST /api/memorials/:id/entries  (respekterar privat/offentligt + gästbrev)
router.post("/:id/entries", (req, res) => {
  const memorial = db.prepare("SELECT * FROM memorials WHERE id=?").get(req.params.id);
  if (!memorial) return res.status(404).json({ error: "Not found" });

  const viewer = req.session?.user || null;

  // Privat: endast ägare (senare ev. kollaboratörer)
  if (!memorial.isPublic) {
    if (!viewer || memorial.ownerId !== viewer.id) {
      return res.status(403).json({ error: "Private memorial" });
    }
  } else {
    // Offentligt: kräv login om inte allowGuestLetters=1
    if (!memorial.allowGuestLetters && !viewer) {
      return res.status(401).json({ error: "Login required" });
    }
  }

  const { title, body, images } = req.body || {};
  if (!body) return res.status(400).json({ error: "body required" });

  const stmt = db.prepare(
    "INSERT INTO entries (memorialId, title, body, imagesJson) VALUES (?, ?, ?, ?)"
  );
  const info = stmt.run(memorial.id, title ?? null, body, images ? JSON.stringify(images) : null);
  const row = db.prepare("SELECT id, title, body, createdAt FROM entries WHERE id = ?").get(info.lastInsertRowid);
  res.status(201).json(row);
});

export default router;
