import { Router } from 'express';
import { z } from 'zod';
import { pool, query } from '../db.js';
import { requireAuth } from '../middleware/requireAuth.js';
import { audit } from '../auditLog.js';

const r = Router();

export const USERNAME = /^[a-z0-9_-]{3,30}$/;

/** A short id for the image a profile currently shows: the upload time, or the stock picture's name. */
export function imageVersion(uploads: { kind: string; updated_at: Date }[], kind: 'avatar' | 'banner', preset: string | null): string | null {
  const up = uploads.find((i) => i.kind === kind);
  if (up) return `u${new Date(up.updated_at).getTime().toString(36)}`;
  return preset ? `p-${preset}` : null;
}

const handle = z.string().trim().max(60).optional().nullable().transform((v) => v || null);
const profileSchema = z.object({
  username: z.string().regex(USERNAME),
  headline: z.string().max(120).optional().nullable(),
  bio: z.string().max(500).optional().nullable(),
  githubUsername: handle,
  leetcodeUsername: handle,
  codeforcesHandle: handle,
});

const visibilitySchema = z.object({
  isPublic: z.boolean().optional(),
  resumePublic: z.boolean().optional(),
}).refine((v) => v.isPublic !== undefined || v.resumePublic !== undefined);

// Public card by username. The owner can also see their own card while it is private.
r.get('/u/:username', async (req, res) => {
  if (!USERNAME.test(req.params.username)) return res.status(404).json({ error: 'Profile not found' });
  const viewer = (req.user as any)?.id ?? null;
  const { rows } = await query(
    `SELECT p.id, p.user_id, p.username, p.headline, p.bio, p.github_username, p.leetcode_username, p.codeforces_handle,
            p.is_public, p.resume_public, p.avatar_preset, p.banner_preset, u.name, u.avatar_url
     FROM profile p JOIN app_user u ON u.id=p.user_id
     WHERE p.username=$1 AND (p.is_public OR p.user_id=$2)`, [req.params.username, viewer]);
  const p = rows[0];
  if (!p) return res.status(404).json({ error: 'Profile not found' });
  const isOwner = viewer === p.user_id;
  const [stats, projects, badges, resume, images, meta, items] = await Promise.all([
    query('SELECT platform, data, synced_at FROM platform_stat WHERE profile_id=$1', [p.id]),
    query('SELECT id, title, description, url, features FROM project WHERE profile_id=$1 ORDER BY position, id', [p.id]),
    query('SELECT id, label, source FROM badge WHERE profile_id=$1 ORDER BY awarded_at DESC', [p.id]),
    query('SELECT 1 FROM resume WHERE profile_id=$1', [p.id]),
    query('SELECT kind, updated_at FROM profile_image WHERE profile_id=$1', [p.id]),
    query('SELECT status, status_at, skills FROM profile WHERE id=$1', [p.id]),
    query('SELECT id, kind, title, org, location, dates, details, url FROM portfolio_item WHERE profile_id=$1 ORDER BY position, id', [p.id]),
  ]);
  const { user_id: _owner, resume_public: resumePublic, avatar_preset: avatarPreset, banner_preset: bannerPreset, ...publicProfile } = p;
  res.json({ profile: publicProfile, stats: stats.rows, projects: projects.rows, badges: badges.rows,
    // The download button only appears when the owner has opted in (the owner always sees their own).
    hasResume: resume.rows.length > 0 && (resumePublic || isOwner),
    hasAvatar: !!avatarPreset || images.rows.some((i) => i.kind === 'avatar'),
    hasBanner: !!bannerPreset || images.rows.some((i) => i.kind === 'banner'),
    // Changes whenever the picture changes. Clients put it in the image URL (?v=) so a browser that
    // cached the old image for a few minutes still loads the new one straight away.
    avatarVersion: imageVersion(images.rows, 'avatar', avatarPreset),
    bannerVersion: imageVersion(images.rows, 'banner', bannerPreset),
    portfolio: { ...meta.rows[0], items: items.rows } });
});

// Current user's profile
r.get('/profile', requireAuth, async (req, res) => {
  const { rows } = await query('SELECT * FROM profile WHERE user_id=$1', [(req.user as any).id]);
  res.json({ profile: rows[0] ?? null });
});

r.put('/profile', requireAuth, async (req, res) => {
  const parsed = profileSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Check the username: 3-30 lowercase letters, numbers, - or _' });
  const d = parsed.data;
  const userId = (req.user as any).id;
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const before = (await client.query(
      'SELECT id, github_username, leetcode_username, codeforces_handle FROM profile WHERE user_id=$1 FOR UPDATE', [userId])).rows[0];
    const { rows } = await client.query(
      `INSERT INTO profile (user_id, username, headline, bio, github_username, leetcode_username, codeforces_handle)
       VALUES ($1,$2,$3,$4,$5,$6,$7)
       ON CONFLICT (user_id) DO UPDATE SET username=EXCLUDED.username, headline=EXCLUDED.headline, bio=EXCLUDED.bio,
         github_username=EXCLUDED.github_username, leetcode_username=EXCLUDED.leetcode_username,
         codeforces_handle=EXCLUDED.codeforces_handle, updated_at=now()
       RETURNING *`,
      [userId, d.username, d.headline ?? null, d.bio ?? null, d.githubUsername, d.leetcodeUsername, d.codeforcesHandle]);
    // An account that was unlinked or switched to another username must not keep showing the old stats.
    if (before) {
      const changed = ([['github', 'github_username', d.githubUsername], ['leetcode', 'leetcode_username', d.leetcodeUsername],
        ['codeforces', 'codeforces_handle', d.codeforcesHandle]] as const)
        .filter(([, col, next]) => (before[col] ?? null) !== next).map(([platform]) => platform);
      if (changed.length) {
        await client.query('DELETE FROM platform_stat WHERE profile_id=$1 AND platform = ANY($2)', [before.id, changed]);
        await client.query('DELETE FROM badge WHERE profile_id=$1 AND source = ANY($2)', [before.id, changed]);
      }
    }
    await client.query('COMMIT');
    res.json({ profile: rows[0] });
  } catch (e: any) {
    await client.query('ROLLBACK');
    if (e.code === '23505') return res.status(409).json({ error: 'Username already taken' });
    throw e;
  } finally {
    client.release();
  }
});

// Who can see the profile, and whether visitors may download the resume PDF.
r.put('/profile/visibility', requireAuth, async (req, res) => {
  const parsed = visibilitySchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Nothing to change' });
  const { rows } = await query(
    `UPDATE profile SET is_public=COALESCE($1, is_public), resume_public=COALESCE($2, resume_public)
     WHERE user_id=$3 RETURNING is_public, resume_public`,
    [parsed.data.isPublic ?? null, parsed.data.resumePublic ?? null, (req.user as any).id]);
  if (!rows[0]) return res.status(409).json({ error: 'Save your profile first' });
  audit((req.user as any).id, 'profile.visibility', { isPublic: rows[0].is_public, resumePublic: rows[0].resume_public });
  res.json(rows[0]);
});

export default r;
