// server/src/routes/auth.js
import { Router } from "express";
import db from "../db.js";
import bcrypt from "bcrypt";

const router = Router();

router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body || {};
    if (!email || !password) {
      return res.status(400).json({ error: "Missing credentials" });
    }

    const userRow = db.prepare("SELECT * FROM users WHERE email=?").get(email);
    if (!userRow) return res.status(401).json({ error: "Invalid email or password" });

    const ok = await bcrypt.compare(password, userRow.passwordHash);
    if (!ok) return res.status(401).json({ error: "Invalid email or password" });

    req.session.regenerate((regenErr) => {
      if (regenErr) {
        console.error("[auth/login] regenerate error:", regenErr);
        return res.status(500).json({ error: "Session error" });
      }

      req.session.user = {
        id: userRow.id,
        email: userRow.email,
        role: userRow.role,
        name: userRow.name ?? null,
      };

      req.session.save((saveErr) => {
        if (saveErr) {
          console.error("[auth/login] save error:", saveErr);
          return res.status(500).json({ error: "Session save failed" });
        }

        res.set("Cache-Control", "no-store");
        return res.json({ user: req.session.user });
      });
    });
  } catch (e) {
    console.error("[auth/login] error:", e);
    return res.status(500).json({ error: "Internal error" });
  }
});

router.post("/logout", (req, res) => {
  try {
    req.session.user = null;
    req.session.destroy(() => {
      res.clearCookie("ilm.sid", { path: "/" });
      res.set("Cache-Control", "no-store");
      res.json({ ok: true });
    });
  } catch {
    res.set("Cache-Control", "no-store");
    res.json({ ok: true });
  }
});

router.get("/me", (req, res) => {
  res.set("Cache-Control", "no-store");
  res.json({ user: req.session.user || null });
});

export default router;
