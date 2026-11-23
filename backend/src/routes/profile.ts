import { Router } from 'express';
import { z } from 'zod';
import { query } from '../db.js';
import { requireAuth } from '../middleware/requireAuth.js';

const r = Router();

const profileSchema = z.object({
  username: z.string().regex(/^[a-z0-9_-]{3,30}$/),
  headline: z.string().max(120).optional().nullable(),
  bio: z.string().max(500).optional().nullable(),
  githubUsername: z.string().max(60).optional().nullable(),
  leetcodeUsername: z.string().max(60).optional().nullable(),
  codeforcesHandle: z.string().max(60).optional().nullable(),
  isPublic: z.boolean().optional(),
});

// Public card by username
r.get('/u/:username', async (req, res) => {
  const { rows } = await query(
    `SELECT p.id, p.user_id, p.username, p.headline, p.bio, p.github_username, p.leetcode_username, p.codeforces_handle,
            u.name, u.avatar_url
     FROM profile p JOIN app_user u ON u.id=p.user_id
     WHERE p.username=$1 AND p.is_public`, [req.params.username]);
  const p = rows[0];
  if (!p) return res.status(404).json({ error: 'Profile not found' });
  const [stats, projects, badges, resume, images, meta, items] = await Promise.all([
    query('SELECT platform, data, synced_at FROM platform_stat WHERE profile_id=$1', [p.id]),
    query('SELECT id, title, description, url, features FROM project WHERE profile_id=$1 ORDER BY position, id', [p.id]),
    query('SELECT id, label, source FROM badge WHERE profile_id=$1 ORDER BY awarded_at DESC', [p.id]),
    query('SELECT 1 FROM resume WHERE profile_id=$1', [p.id]),
    query('SELECT kind FROM profile_image WHERE profile_id=$1', [p.id]),
    query('SELECT status, status_at, skills FROM profile WHERE id=$1', [p.id]),
    query('SELECT id, kind, title, org, location, dates, details, url FROM portfolio_item WHERE profile_id=$1 ORDER BY position, id', [p.id]),
  ]);
  if ((req.user as any)?.id !== p.user_id) await query('INSERT INTO profile_view (profile_id) VALUES ($1)', [p.id]);
  const { user_id: _owner, ...publicProfile } = p;
  res.json({ profile: publicProfile, stats: stats.rows, projects: projects.rows, badges: badges.rows, hasResume: resume.rows.length > 0,
    hasAvatar: images.rows.some((i) => i.kind === 'avatar'), hasBanner: images.rows.some((i) => i.kind === 'banner'),
    portfolio: { ...meta.rows[0], items: items.rows } });
});

// Current user's profile
r.get('/profile', requireAuth, async (req, res) => {
  const { rows } = await query('SELECT * FROM profile WHERE user_id=$1', [(req.user as any).id]);
  res.json({ profile: rows[0] ?? null });
});

r.put('/profile', requireAuth, async (req, res) => {
  const parsed = profileSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
  const d = parsed.data;
  try {
    const { rows } = await query(
      `INSERT INTO profile (user_id, username, headline, bio, github_username, leetcode_username, codeforces_handle, is_public)
       VALUES ($1,$2,$3,$4,$5,$6,$7,COALESCE($8,TRUE))
       ON CONFLICT (user_id) DO UPDATE SET username=EXCLUDED.username, headline=EXCLUDED.headline, bio=EXCLUDED.bio,
         github_username=EXCLUDED.github_username, leetcode_username=EXCLUDED.leetcode_username,
         codeforces_handle=EXCLUDED.codeforces_handle, is_public=COALESCE($8, profile.is_public), updated_at=now()
       RETURNING *`,
      [(req.user as any).id, d.username, d.headline ?? null, d.bio ?? null, d.githubUsername ?? null,
       d.leetcodeUsername ?? null, d.codeforcesHandle ?? null, d.isPublic ?? null]);
    res.json({ profile: rows[0] });
  } catch (e: any) {
    if (e.code === '23505') return res.status(409).json({ error: 'Username already taken' });
    throw e;
  }
});

export default r;
