// server/routes/me.js
import { Router } from 'express'
import { requireAuth } from '../middleware/requireAuth.js'

const router = Router()

// GET /api/me  – kräver login
router.get('/', requireAuth, (req, res) => {
  const { id, name, email, role } = req.session.user
  res.json({ id, name, email, role })
})

export default router
