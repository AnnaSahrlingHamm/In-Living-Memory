// server/src/routes/memorialImages.js
import { Router } from "express";
import db from "../db.js";
import multer from "multer";
import path from "path";
import fs from "fs";
import sharp from "sharp";
import { nanoid } from "nanoid";

const router = Router();

const OUT_DIR = path.join(process.cwd(), "public", "images", "memorials");
fs.mkdirSync(OUT_DIR, { recursive: true });

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 8 * 1024 * 1024 },
  fileFilter: (_, file, cb) => {
    const ok = /^image\/(jpe?g|png|webp|gif)$/i.test(file.mimetype);
    cb(ok ? null : new Error("Only image uploads are allowed"), ok);
  },
});

// reuse ownership check
function requireOwner(req, res, next) {
  const m = db.prepare("SELECT id, ownerId, isPublic FROM memorials WHERE id=?").get(req.params.id);
  if (!m) return res.status(404).json({ error: "Not found" });
  if (!req.session?.user) return res.status(401).json({ error: "Unauthorized" });
  if (m.ownerId !== req.session.user.id && req.session.user.role !== "admin") {
    return res.status(403).json({ error: "Forbidden" });
  }
  req.db_memorial = m;
  next();
}
function canView(memorial, user) {
  if (memorial.isPublic) return true;
  if (!user) return false;
  return memorial.ownerId === user.id;
}

/* GET images */
router.get("/:id/images", (req, res) => {
  const memorial = db.prepare("SELECT * FROM memorials WHERE id=?").get(req.params.id);
  if (!memorial) return res.status(404).json({ error: "Not found" });

  if (!canView(memorial, req.session?.user || null))
    return res.status(403).json({ error: "Private memorial" });

  const rows = db.prepare(`
    SELECT id, imageUrl, caption, sortOrder, createdAt
    FROM memorial_images
    WHERE memorialId=?
    ORDER BY sortOrder ASC, id ASC
  `).all(memorial.id);

  res.json(rows);
});

/* POST images (multiple) */
router.post("/:id/images", requireOwner, upload.array("images", 12), async (req, res) => {
  try {
    const files = req.files || [];
    if (!files.length) return res.status(400).json({ error: "No files" });

    const insert = db.prepare(`
      INSERT INTO memorial_images (memorialId, imageUrl, caption, sortOrder)
      VALUES (?, ?, ?, ?)
    `);
    const select = db.prepare(`
      SELECT id, imageUrl, caption, sortOrder, createdAt FROM memorial_images WHERE id=?
    `);

    const saved = [];

    for (const [i, f] of files.entries()) {
      const name = `${Date.now()}-${nanoid(8)}.webp`;
      const outPath = path.join(OUT_DIR, name);

      // enkel resize till maxbredd 1600px
      await sharp(f.buffer).resize({ width: 1600 }).toFormat("webp").toFile(outPath);

      const url = `/images/memorials/${name}`;
      const info = insert.run(req.params.id, url, null, 0);
      saved.push(select.get(info.lastInsertRowid));
    }

    res.status(201).json(saved);
  } catch (e) {
    res.status(400).json({ error: e.message });
  }
});

/* PATCH order */
router.patch("/:id/images/order", requireOwner, (req, res) => {
  const { order } = req.body || []; // [{id, sortOrder}]
  if (!Array.isArray(order)) return res.status(400).json({ error: "order must be array" });

  const update = db.prepare("UPDATE memorial_images SET sortOrder=? WHERE id=? AND memorialId=?");
  const tx = db.transaction(() => {
    for (const it of order) update.run(Number(it.sortOrder || 0), Number(it.id), Number(req.params.id));
  });
  tx();

  const rows = db.prepare(`
    SELECT id, imageUrl, caption, sortOrder, createdAt
    FROM memorial_images
    WHERE memorialId=?
    ORDER BY sortOrder ASC, id ASC
  `).all(req.params.id);

  res.json(rows);
});

/* DELETE one image row (does not delete the file – valfritt att lägga till) */
router.delete("/:id/images/:imageId", requireOwner, (req, res) => {
  const info = db.prepare(
    "DELETE FROM memorial_images WHERE id=? AND memorialId=?"
  ).run(req.params.imageId, req.params.id);
  if (info.changes === 0) return res.status(404).json({ error: "Not found" });
  res.json({ ok: true });
});

export default router;
