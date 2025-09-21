import { Router } from "express";
import db from "../db.js";
import bcrypt from "bcrypt";

const router = Router();

router.post("/login", async (req, res) => {
  const { email, password } = req.body || {};
  if (!email || !password) return res.status(400).json({ error: "Missing credentials" });

  const user = db.prepare("SELECT * FROM users WHERE email = ?").get(email);
  if (!user) return res.status(401).json({ error: "Invalid email or password" });

  const ok = await bcrypt.compare(password, user.passwordHash);
  if (!ok) return res.status(401).json({ error: "Invalid email or password" });

  // ✅ inkludera name i sessionen
  req.session.user = { id: user.id, email: user.email, role: user.role, name: user.name ?? null };
  res.json({ user: req.session.user });
});

// POST /api/auth/logout
router.post("/logout", (req, res) => {
  req.session.user = null;

  req.session.destroy(err => {
    
    res.clearCookie('ilm.sid', { path: '/' });  // <-- byt 'sid' till ditt riktiga namn
    return res.json({ ok: true });
    });
});

// GET /api/auth/me
router.get("/me", (req, res) => {
  res.json({ user: req.session.user || null });
});

export default router;
