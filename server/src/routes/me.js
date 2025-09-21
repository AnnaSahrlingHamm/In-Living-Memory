// server/routes/me.js – "mjuk" variant
import { Router } from 'express'
const router = Router()

router.get('/', (req, res) => {
  const u = req.session?.user ?? null
  res.json({ user: u })
});

export default router

