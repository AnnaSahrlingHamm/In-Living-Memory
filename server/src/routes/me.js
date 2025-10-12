import { Router } from 'express'
const router = Router()

router.get("/", (req, res) => {
  if (!req.session?.user) return res.json(null);
  const { id, username, email, name } = req.session.user;
  res.json({ id, username, email, name });
});


export default router

