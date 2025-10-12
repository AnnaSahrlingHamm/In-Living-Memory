// server/src/middleware/requireAdmin.js
export function requireAdmin(req, res, next) {
  const user = req.session?.user;
  if (user && user.role === "admin") {
    return next();
  }

  console.warn("[requireAdmin] Forbidden request:", req.method, req.originalUrl, "by", user?.email);
  res.status(403).json({ error: "Forbidden – admin only" });
}
