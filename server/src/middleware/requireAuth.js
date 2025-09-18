
export function requireAuth(req, res, next) {
  if (!req.session?.user) {
    return res.status(401).json({ error: 'Login required' })
  }
  next()
}

export function canViewMemorial(memorial, user) {
  if (!memorial) return false;
  if (memorial.isPublic) return true;
  if (!user) return false;
  if (memorial.ownerId === user.id) return true;
  // collaborator check (future-ready)
  // const collab = db.prepare("SELECT 1 FROM memorial_collaborators WHERE memorialId=? AND userId=?").get(memorial.id, user.id);
  // if (collab) return true;
  return false;
}

export function requireOwner(req, res, next) {
  const m = req.db_memorial || null; // allow upstream preload
  const memorial = m ?? req.db.get("SELECT ownerId FROM memorials WHERE id=?", req.params.id);
  if (!memorial) return res.status(404).json({ error: "Not found" });
  if (memorial.ownerId !== req.session.user.id && req.session.user.role !== "admin")
    return res.status(403).json({ error: "Forbidden" });
  next();
}

export function requireAdmin(req, res, next) {
  if (req.session?.user?.role !== "admin") {
    return res.status(403).json({ error: "Forbidden" });
  }
  next();
}