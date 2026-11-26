import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { query } from '../db.js';
import { requireAuth } from '../middleware/requireAuth.js';
import { syncProfile } from '../sync/service.js';

const r = Router();

// Syncing hits third-party APIs, so keep it tighter than the global limit (counted per user).
const syncLimiter = rateLimit({
  windowMs: 10 * 60_000, limit: 5, standardHeaders: true, legacyHeaders: false,
  keyGenerator: (req) => `user:${(req.user as any).id}`,
});

r.post('/profile/sync', requireAuth, syncLimiter, async (req, res) => {
  const { rows } = await query('SELECT id FROM profile WHERE user_id=$1', [(req.user as any).id]);
  if (!rows[0]) return res.status(400).json({ error: 'Create your profile first' });
  res.json({ results: await syncProfile(rows[0].id) });
});

export default r;
