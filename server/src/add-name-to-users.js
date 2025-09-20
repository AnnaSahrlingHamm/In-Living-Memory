import db from "./db.js"; // <-- eftersom filen ligger i samma mapp som db.js
// resten samma
const cols = db.prepare("PRAGMA table_info(users)").all();
const hasName = cols.some(c => c.name === "name");

if (!hasName) {
  db.exec("ALTER TABLE users ADD COLUMN name TEXT");
  console.log("✔ Added 'name' column to users");
} else {
  console.log("ℹ 'name' already exists on users");
}
