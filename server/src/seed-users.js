
import db from "./db.js";
import bcrypt from "bcrypt";

const users = [
  { email: "admin@example.com",  pass: "Admin!234", role: "admin" }, //Admin has no functionality in this app yet, but it's here for demonstration purposes.
  { email: "user1@example.com",   pass: "User!234",  role: "user"  },
  { email: "user2@example.com",   pass: "User!567",  role: "user"  }

];

for (const u of users) {
  const hash = await bcrypt.hash(u.pass, 12);
  try {
    db.prepare("INSERT INTO users (email, passwordHash, role) VALUES (?, ?, ?)")
      .run(u.email, hash, u.role);
  } catch {
     console.log("Exists:", u.email);
  }
}
console.log("Seed clear.");
