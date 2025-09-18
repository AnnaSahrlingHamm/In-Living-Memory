import { Router } from "express";
import db from "../db.js";
import multer from "multer";
import path from "path";
import { nanoid } from "nanoid";

const router = Router();

// Multer för kategori-bilder
const storage = multer.diskStorage({
  destination: (_, __, cb) => cb(null, "server/public/images/categories"),
  filename: (_, file, cb) => {
    const ext = path.extname(file.originalname);
    cb(null, `${nanoid(8)}${ext}`);
  }
});
const upload = multer({ storage });

// GET /api/categories
router.get("/", (req, res) => {
  const rows = db.prepare("SELECT * FROM categories ORDER BY createdAt DESC").all();
  res.json(rows);
});

// POST /api/categories (name, image)
router.post("/", upload.single("image"), (req, res) => {
  const { name } = req.body;
  if (!name || name.length > 25) return res.status(400).json({ error: "name required, max 25" });

  const imageUrl = req.file ? `/images/categories/${req.file.filename}` : null;

  try {
    const info = db.prepare("INSERT INTO categories (name, imageUrl) VALUES (?, ?)").run(name, imageUrl);
    const row = db.prepare("SELECT * FROM categories WHERE id = ?").get(info.lastInsertRowid);
    res.status(201).json(row);
  } catch (e) {
    res.status(400).json({ error: e.message });
  }
});

export default router;
