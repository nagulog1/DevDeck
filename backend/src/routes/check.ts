import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { requireAuth } from '../middleware/requireAuth.js';
import { platformExists } from '../sync/fetchers.js';

const r = Router();
const limiter = rateLimit({ windowMs: 60_000, limit: 30, standardHeaders: true, legacyHeaders: false });

// Does this username exist on the platform? Used for the green check next to account fields.
r.get('/check/:platform/:id', requireAuth, limiter, async (req, res) => {
  const platform = String(req.params.platform), id = String(req.params.id);
  if (!['github', 'leetcode', 'codeforces'].includes(platform) || !/^[A-Za-z0-9_.-]{1,40}$/.test(id))
    return res.status(400).json({ error: 'Invalid platform or username' });
  res.json({ valid: await platformExists(platform, id) });
});

export default r;
