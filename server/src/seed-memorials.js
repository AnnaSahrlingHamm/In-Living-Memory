// server/src/seed-memorials.js
import db from "./db.js";

// enkel slugify
function slugify(str) {
  return str
    .toLowerCase()
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)+/g, "");
}

// Hjälpare för säkert namn (din kolumn har CHECK length(name) <= 25)
function clipName(name) {
  return name.length > 25 ? name.slice(0, 25) : name;
}

// ----- DUMMYDATA -----
const memorials = [
  {
    ownerId: 1,                                // admin@example.com
    name: "Anna Lindström",
    birthDate: "1952-01-01",
    deathDate: "2024-02-15",
    location: "Lund, Sverige",
    bio: "Anna älskade havet, böcker och att samla familjen på söndagar.",
    coverImageUrl: "/uploads/anna1.jpg",
    isPublic: 1,
    allowGuestLetters: 1,
  },
  {
    ownerId: 2,                                // user1@example.com
    name: "Erik Nilsson",
    birthDate: "1945-05-12",
    deathDate: "2019-08-03",
    location: "Göteborg, Sverige",
    bio: "Erik var en passionerad fiskare och en trogen vän.",
    coverImageUrl: "/uploads/erik1.jpg",
    isPublic: 1,
    allowGuestLetters: 1,
  },
];

const entries = [
  { memorial: "Anna Lindström", authorUserId: 2, title: "Tack", body: "Tack för allt, mormor." },
  { memorial: "Anna Lindström", authorUserId: 3, title: "Vi saknar dig", body: "Vi saknar dig varje dag." },
  { memorial: "Erik Nilsson",   authorUserId: 1, title: "På återseende", body: "Havet känns inte detsamma utan dig." },
];

const images = [
  { memorial: "Anna Lindström", imageUrl: "/uploads/anna2.jpg", caption: "Anna på stranden", sortOrder: 1 },
  { memorial: "Erik Nilsson",   imageUrl: "/uploads/erik2.jpg", caption: "Erik med sin fångst", sortOrder: 1 },
];

// ----- INSERTS -----
function upsertMemorial(m) {
  const name = clipName(m.name);
  const slug = slugify(name);
  try {
    const res = db.prepare(`
      INSERT INTO memorials (
        ownerId, name, slug, bio, coverImageUrl,
        birthDate, deathDate, location, isPublic, allowGuestLetters
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      m.ownerId, name, slug, m.bio ?? null, m.coverImageUrl ?? null,
      m.birthDate ?? null, m.deathDate ?? null, m.location ?? null,
      m.isPublic ? 1 : 0, m.allowGuestLetters ? 1 : 0
    );
    console.log("Inserted memorial:", name);
    return res.lastInsertRowid;
  } catch (err) {
    // Finns redan → hämta id
    const row = db.prepare(`SELECT id FROM memorials WHERE slug=?`).get(slug);
    if (!row) throw err;
    console.log("Exists memorial:", name);
    return row.id;
  }
}

function insertEntry(memorialId, e) {
  try {
    db.prepare(`
      INSERT INTO entries (memorialId, authorUserId, title, body, imagesJson, createdAt)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(
      memorialId, e.authorUserId ?? null, e.title ?? null, e.body,
      e.imagesJson ? JSON.stringify(e.imagesJson) : null,
      new Date().toISOString()
    );
    console.log("Inserted entry:", e.title || "(utan titel)");
  } catch (err) {
    console.log("Entry skipped:", e.title || "(utan titel)", "-", err.message);
  }
}

function insertMemorialImage(memorialId, img) {
  try {
    db.prepare(`
      INSERT INTO memorial_images (memorialId, imageUrl, caption, sortOrder)
      VALUES (?, ?, ?, ?)
    `).run(
      memorialId, img.imageUrl, img.caption ?? null, img.sortOrder ?? 0
    );
    console.log("Inserted image:", img.imageUrl);
  } catch (err) {
    console.log("Image skipped:", img.imageUrl, "-", err.message);
  }
}

function seed() {
  for (const m of memorials) {
    const memorialId = upsertMemorial(m);

    for (const e of entries.filter(x => x.memorial === m.name)) {
      insertEntry(memorialId, e);
    }
    for (const img of images.filter(x => x.memorial === m.name)) {
      insertMemorialImage(memorialId, img);
    }
  }
}

seed();
console.log("Seed memorials done.");
