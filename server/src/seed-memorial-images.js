import Database from "better-sqlite3";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const db = new Database(
  path.join(__dirname, "../data/database.sqlite")
);

const images = [
  {
    memorialId: 2,
    files: ["erik1.webp", "erik2.webp"],
  },

  {
    memorialId: 3,
    files: ["1758477273481-berit-hero.webp"],
  },

  {
    memorialId: 4,
    files: ["Lena.webp", "Lena2.webp"],
  },

  {
    memorialId: 5,
    files: [
      "1760293647096-ZDtpcM8p.webp",
    ],
  },
];

// Bara i dev – undvik dubletter
db.prepare("DELETE FROM memorial_images WHERE memorialId != 6").run();

const insert = db.prepare(`
INSERT INTO memorial_images
(memorialId, imageUrl, caption, sortOrder, createdAt)
VALUES (?, ?, NULL, ?, datetime('now'))
`);

for (const memorial of images) {
  memorial.files.forEach((file, index) => {
    insert.run(
      memorial.memorialId,
      `/images/memorials/${file}`,
      index
    );
  });
}

console.log("✅ Memorial images seeded");

db.close();