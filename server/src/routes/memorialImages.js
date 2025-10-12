// server/src/routes/memorialImages.js
import { Router } from "express";
import db from "../db.js";
import multer from "multer";
import path from "path";
import fs from "fs";
import sharp from "sharp";
import { nanoid } from "nanoid";

const router = Router();

// ===================== Paths/konstanter =====================
const OUT_DIR = path.join(process.cwd(), "public", "images", "memorials");
fs.mkdirSync(OUT_DIR, { recursive: true });

// Storlekar som genereras
const WIDTHS = [480, 800, 1200, 1600];
// Standard "sizes" som funkar bra med layouten i detaljsidan
const DEFAULT_SIZES = "(max-width: 700px) 92vw, (max-width: 1200px) 80vw, 980px";

// ===================== Multer (upload) =====================
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 12 * 1024 * 1024 }, // 12MB
  fileFilter: (_, file, cb) => {
    const ok = /^image\/(jpe?g|png|webp|gif|heic|heif)$/i.test(file.mimetype);
    cb(ok ? null : new Error("Only image uploads are allowed"), ok);
  },
});

// ===================== Hjälpare =====================
function safeJoin(...parts) {
  return path.join(...parts);
}

// Skapa filnamn för en viss bredd
function filename(base, w, ext = "webp") {
  return `${base}-${w}.${ext}`;
}

// Bygg srcset-sträng av widths + basnamn
function buildSrcSet(base) {
  return WIDTHS.map((w) => `/images/memorials/${filename(base, w)} ${w}w`).join(", ");
}

// Försöker härleda basnamn från en URL i formatet "...-1200.webp"
function tryExtractBaseFromUrl(url) {
  const m = url.match(/^(.*)-(\d+)\.webp$/); // fångar upp "…-1200.webp"
  if (!m) return null;
  return m[1]; // basnamn utan "-1200.webp"
}

// Spara flera storlekar av en bildbuffer och returnera { base, src, srcset }
async function saveVariants(buffer) {
  const base = `${Date.now()}-${nanoid(8)}`;

  // Generera varianter
  await Promise.all(
    WIDTHS.map(async (w) => {
      // rotate() läser Exif-orientering
      const out = safeJoin(OUT_DIR, filename(base, w));
      await sharp(buffer)
        .rotate()
        .resize({ width: w, fit: "cover", position: "attention" })
        .toFormat("webp")
        .toFile(out);
    })
  );

  const largest = Math.max(...WIDTHS);
  const src = `/images/memorials/${filename(base, largest)}`;
  const srcset = buildSrcSet(base);
  return { base, src, srcset };
}

// ===================== Auth/ägarskap =====================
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

// ===================== GET /:id/images =====================
router.get("/:id/images", (req, res) => {
  const memorial = db.prepare("SELECT * FROM memorials WHERE id=?").get(req.params.id);
  if (!memorial) return res.status(404).json({ error: "Not found" });

  if (!canView(memorial, req.session?.user || null))
    return res.status(403).json({ error: "Private memorial" });

  const rows = db
    .prepare(
      `
      SELECT id, imageUrl, caption, sortOrder, createdAt
      FROM memorial_images
      WHERE memorialId=?
      ORDER BY sortOrder ASC, id ASC
    `
    )
    .all(memorial.id);

  // Enrich:a: returnera src/srcset/sizes även om imageUrl redan finns
  const enriched = rows.map((r) => {
    // Om imageUrl följer "-<w>.webp"-mönstret kan vi återskapa srcset
    const base = tryExtractBaseFromUrl(r.imageUrl);
    if (base) {
      return {
        id: r.id,
        caption: r.caption,
        sortOrder: r.sortOrder,
        createdAt: r.createdAt,
        src: `/images/memorials/${filename(base, Math.max(...WIDTHS))}`,
        srcset: buildSrcSet(base),
        sizes: DEFAULT_SIZES,
      };
    }
    // fallback/legacy – leverera originalfält + enkel src
    return {
      id: r.id,
      caption: r.caption,
      sortOrder: r.sortOrder,
      createdAt: r.createdAt,
      src: r.imageUrl,
      srcset: undefined,
      sizes: DEFAULT_SIZES,
    };
  });

  res.json(enriched);
});

// ===================== POST /:id/images =====================
router.post("/:id/images", requireOwner, upload.array("images", 12), async (req, res) => {
  try {
    const files = req.files || [];
    if (!files.length) return res.status(400).json({ error: "No files" });

    const insert = db.prepare(
      `
      INSERT INTO memorial_images (memorialId, imageUrl, caption, sortOrder)
      VALUES (?, ?, ?, ?)
    `
    );
    const select = db.prepare(
      `
      SELECT id, imageUrl, caption, sortOrder, createdAt
      FROM memorial_images
      WHERE id=?
    `
    );

    const saved = [];

    for (const f of files) {
      // Skapa varianter
      const { src, srcset, base } = await saveVariants(f.buffer);

      // Spara huvud-URL (största) i DB för bakåtkompatibilitet
      const info = insert.run(req.params.id, src, null, 0);
      const row = select.get(info.lastInsertRowid);

      saved.push({
        id: row.id,
        caption: row.caption,
        sortOrder: row.sortOrder,
        createdAt: row.createdAt,
        src,
        srcset,
        sizes: DEFAULT_SIZES,
        // (valfri debug) baseName: base
      });
    }

    res.status(201).json(saved);
  } catch (e) {
    res.status(400).json({ error: e.message });
  }
});

// ===================== PATCH /:id/images/order =====================
router.patch("/:id/images/order", requireOwner, (req, res) => {
  const { order } = req.body || []; // [{id, sortOrder}]
  if (!Array.isArray(order)) return res.status(400).json({ error: "order must be array" });

  const update = db.prepare("UPDATE memorial_images SET sortOrder=? WHERE id=? AND memorialId=?");
  const tx = db.transaction(() => {
    for (const it of order) update.run(Number(it.sortOrder || 0), Number(it.id), Number(req.params.id));
  });
  tx();

  const rows = db
    .prepare(
      `
      SELECT id, imageUrl, caption, sortOrder, createdAt
      FROM memorial_images
      WHERE memorialId=?
      ORDER BY sortOrder ASC, id ASC
    `
    )
    .all(req.params.id);

  // Enrich:a svaret här också för konsekvens
  const baseOrSrc = rows.map((r) => {
    const base = tryExtractBaseFromUrl(r.imageUrl);
    if (base) {
      return {
        id: r.id,
        caption: r.caption,
        sortOrder: r.sortOrder,
        createdAt: r.createdAt,
        src: `/images/memorials/${filename(base, Math.max(...WIDTHS))}`,
        srcset: buildSrcSet(base),
        sizes: DEFAULT_SIZES,
      };
    }
    return {
      id: r.id,
      caption: r.caption,
      sortOrder: r.sortOrder,
      createdAt: r.createdAt,
      src: r.imageUrl,
      srcset: undefined,
      sizes: DEFAULT_SIZES,
    };
  });

  res.json(baseOrSrc);
});

// ===================== DELETE /:id/images/:imageId =====================
// Obs: raderar inte bildfilerna på disk (behålls för enkelhet i detta steg).
router.delete("/:id/images/:imageId", requireOwner, (req, res) => {
  const info = db
    .prepare("DELETE FROM memorial_images WHERE id=? AND memorialId=?")
    .run(req.params.imageId, req.params.id);
  if (info.changes === 0) return res.status(404).json({ error: "Not found" });
  res.json({ ok: true });
});

export default router;
