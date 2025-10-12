router.put("/:id", requireAuth, requireOwner, (req, res) => {
  try {
    const prev = db.prepare("SELECT * FROM memorials WHERE id=?").get(req.params.id);
    if (!prev) return res.status(404).json({ error: "Not found" });

    const {
      name,
      bio,
      birthDate,
      deathDate,
      location,
      isPublic,
      allowGuestLetters,
    } = req.body || {};

    const nm = (name ?? prev.name)?.trim();
    if (!nm || nm.length > 25) {
      return res.status(400).json({ error: "name required, max 25 chars" });
    }

    let newSlug = prev.slug;
    if (nm !== prev.name) {
      const baseSlug = slugify(nm);
      newSlug = makeUniqueSlug(baseSlug);
    }

    db.prepare(`
      UPDATE memorials
      SET name=?, slug=?, bio=?, birthDate=?, deathDate=?, location=?, isPublic=?, allowGuestLetters=?
      WHERE id=?
    `).run(
      nm,
      newSlug,
      bio ?? prev.bio,
      birthDate ?? prev.birthDate,
      deathDate ?? prev.deathDate,
      location ?? prev.location,
      isPublic ? 1 : 0,
      allowGuestLetters ? 1 : 0,
      req.params.id
    );

    const row = db.prepare("SELECT * FROM memorials WHERE id=?").get(req.params.id);
    res.json(row);
  } catch (e) {
    res.status(400).json({ error: e.message });
  }
});