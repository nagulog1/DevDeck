import { Router } from 'express';
import { z } from 'zod';
import { query } from '../db.js';
import { requireAuth } from '../middleware/requireAuth.js';
import { audit } from '../auditLog.js';

const r = Router();

// Display name shown on the card and portfolio. Stored apart from the Google name so sign-in doesn't reset it.
const accountSchema = z.object({
  name: z.string().transform((s) => s.replace(/\s+/g, ' ').trim()).pipe(z.string().min(1).max(60)),
});

r.put('/account', requireAuth, async (req, res) => {
  const parsed = accountSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Name must be between 1 and 60 characters' });
  const id = (req.user as any).id;
  const { rows } = await query(
    'UPDATE app_user SET name=$1, name_custom=true WHERE id=$2 RETURNING id, email, name, avatar_url',
    [parsed.data.name, id]);
  const u = rows[0];
  res.json({ user: { id: u.id, email: u.email, name: u.name, avatarUrl: u.avatar_url } });
});

// Deletes the account and everything stored for it (profile, resume, photos, projects, stats) via
// ON DELETE CASCADE, then ends the session. The username must be typed back to confirm.
r.delete('/account', requireAuth, async (req, res, next) => {
  const id = (req.user as any).id;
  const { rows } = await query('SELECT username FROM profile WHERE user_id=$1', [id]);
  const expected = rows[0]?.username ?? 'delete';
  if (req.body?.confirm !== expected) return res.status(400).json({ error: `Type ${expected} to confirm` });
  await query('DELETE FROM app_user WHERE id=$1', [id]);
  audit(id, 'account.delete');
  req.logout((err) => {
    if (err) return next(err);
    req.session.destroy(() => res.json({ ok: true }));
  });
});

export default r;
