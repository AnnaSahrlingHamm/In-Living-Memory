// server/src/migrate.js
import db from "./db.js";

const sql = `
PRAGMA foreign_keys = ON;

-- USERS
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  email TEXT NOT NULL UNIQUE,
  passwordHash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'user',         -- 'admin' | 'user'
  createdAt TEXT NOT NULL DEFAULT (datetime('now'))
);

-- MEMORIALS (ägs av user, privat som default)
CREATE TABLE IF NOT EXISTS memorials (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  ownerId INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name TEXT NOT NULL CHECK(length(name) <= 25),
  slug TEXT NOT NULL UNIQUE,
  bio TEXT,
  coverImageUrl TEXT,                         -- huvudbild (valfritt)
  birthDate TEXT,                             -- 'YYYY-MM-DD'
  deathDate TEXT,
  location TEXT,
  isPublic INTEGER NOT NULL DEFAULT 0,        -- 0=privat (default), 1=offentlig
  allowGuestLetters INTEGER NOT NULL DEFAULT 0,
  createdAt TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS memorials_owner_idx  ON memorials(ownerId);
CREATE INDEX IF NOT EXISTS memorials_public_idx ON memorials(isPublic);
CREATE INDEX IF NOT EXISTS memorials_name_idx   ON memorials(name);

-- FLERA BILDER / GALLERI PER MEMORIAL
CREATE TABLE IF NOT EXISTS memorial_images (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  memorialId INTEGER NOT NULL REFERENCES memorials(id) ON DELETE CASCADE,
  imageUrl TEXT NOT NULL,                     -- /images/memorials/abc.jpg
  caption TEXT,
  sortOrder INTEGER DEFAULT 0,
  createdAt TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS memorial_images_mem_idx ON memorial_images(memorialId);

-- BREV/ENTRIES
CREATE TABLE IF NOT EXISTS entries (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  memorialId INTEGER NOT NULL REFERENCES memorials(id) ON DELETE CASCADE,
  authorUserId INTEGER REFERENCES users(id),
  title TEXT,
  body TEXT NOT NULL,
  imagesJson TEXT,                            -- valfritt, för bilder i brev
  createdAt TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS entries_memorial_idx ON entries(memorialId);

-- (VALFRITT) KATEGORIER
CREATE TABLE IF NOT EXISTS categories (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL UNIQUE CHECK(length(name) <= 25),
  imageUrl TEXT,
  createdAt TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS memorial_categories (
  memorialId INTEGER NOT NULL REFERENCES memorials(id) ON DELETE CASCADE,
  categoryId INTEGER NOT NULL REFERENCES categories(id) ON DELETE CASCADE,
  PRIMARY KEY (memorialId, categoryId)
);

-- (VALFRITT, framtid) Kollaboratörer
CREATE TABLE IF NOT EXISTS memorial_collaborators (
  memorialId INTEGER NOT NULL REFERENCES memorials(id) ON DELETE CASCADE,
  userId INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  role TEXT NOT NULL DEFAULT 'editor',
  PRIMARY KEY (memorialId, userId)
);

-- (VALFRITT) Påminnelser
CREATE TABLE IF NOT EXISTS reminders (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  memorialId INTEGER NOT NULL REFERENCES memorials(id) ON DELETE CASCADE,
  kind TEXT NOT NULL,
  date TEXT NOT NULL,                         -- nästa datum att visa
  note TEXT,
  createdAt TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS reminders_mem_idx ON reminders(memorialId);
`;

db.exec(sql);
console.log("Migration complete.");
