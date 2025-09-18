import { Router } from "express";
import db from "../db.js";
import multer from "multer";
import path from "path";
import { nanoid } from "nanoid";

const router = Router();

// Lagra bilder i samma katalog som cover-bilder
const storage = multer.diskStorage({
  destination: (_, __, cb) => cb(null, "server/public/images/memorials"),
  filename: (_, file, cb) => cb(null, `${nanoid(8)}${path.extname(file.originalname)}`)
});
const upload = multer({ storage });

// Behörighet: ägaren (eller admin) får ändra; alla får läsa om memorial är public
function canView(memorial, user) {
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
  next();
}

// GET /api/memorials/:id/images
router.get("/:id/images", (req, res) => {
  const memorial = db.prepare("SELECT * FROM memorials WHERE id=?").get(req.params.id);
  if (!memorial) return res.status(404).json({ error: "Not found" });

  const viewer = req.session?.user || null;
  if (!canView(memorial, viewer)) return res.status(403).json({ error: "Private memorial" });

  const rows = db.prepare(
    "SELECT id, imageUrl, caption, sortOrder, createdAt FROM memorial_images WHERE memorialId=? ORDER BY sortOrder ASC, id ASC"
  ).all(memorial.id);
  res.json(rows);
});

// POST /api/memorials/:id/images  (ägare: ladda upp 1..n bilder)
router.post("/:id/images", requireOwner, upload.array("images", 10), (req, res) => {
  const files = req.files || [];
  if (!files.length) return res.status(400).json({ error: "No files" });

  const rows = [];
  const insert = db.prepare("INSERT INTO memorial_images (memorialId, imageUrl, caption, sortOrder) VALUES (?, ?, ?, ?)");
  const get = db.prepare("SELECT id, imageUrl, caption, sortOrder, createdAt FROM memorial_images WHERE id=?");

  const tx = db.transaction(() => {
    for (const [i, f] of files.entries()) {
      const url = `/images/memorials/${f.filename}`;
      const info = insert.run(Number(req.params.id), url, null, 0);
      rows.push(get.get(info.lastInsertRowid));
    }
  });

  try {
    tx();
    res.status(201).json(rows);
  } catch (e) {
    res.status(400).json({ error: e.message });
  }
});

// PATCH /api/memorials/:id/images/order  (ägare: uppdatera sortering)
router.patch("/:id/images/order", requireOwner, (req, res) => {
  const { order } = req.body || {}; // array av {id, sortOrder}
  if (!Array.isArray(order)) return res.status(400).json({ error: "order must be array" });

  const update = db.prepare("UPDATE memorial_images SET sortOrder=? WHERE id=? AND memorialId=?");
  const tx = db.transaction(() => {
    for (const it of order) {
      update.run(Number(it.sortOrder || 0), Number(it.id), Number(req.params.id));
    }
  });

  try {
    tx();
    const rows = db.prepare(
      "SELECT id, imageUrl, caption, sortOrder, createdAt FROM memorial_images WHERE memorialId=? ORDER BY sortOrder ASC, id ASC"
    ).all(req.params.id);
    res.json(rows);
  } catch (e) {
    res.status(400).json({ error: e.message });
  }
});

// DELETE /api/memorials/:id/images/:imageId  (ägare: ta bort en bild)
router.delete("/:id/images/:imageId", requireOwner, (req, res) => {
  const info = db.prepare("DELETE FROM memorial_images WHERE id=? AND memorialId=?")
                 .run(req.params.imageId, req.params.id);
  if (info.changes === 0) return res.status(404).json({ error: "Not found" });
  res.json({ ok: true });
});

export default router;
