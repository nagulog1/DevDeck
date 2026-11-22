import { Router } from 'express';
import { z } from 'zod';
import { query } from '../db.js';
import { requireAuth } from '../middleware/requireAuth.js';
import { fetchGithubRepos } from '../sync/fetchers.js';

const r = Router();
r.use(['/projects', '/badges'], requireAuth);

const httpUrl = z.string().url().max(300).refine((u) => /^https?:\/\//i.test(u), 'URL must start with http or https');
const projectSchema = z.object({
  title: z.string().trim().min(1).max(80),
  description: z.string().trim().max(240).optional().nullable(),
  url: httpUrl.optional().nullable().or(z.literal('')),
});
const badgeSchema = z.object({ label: z.string().trim().min(1).max(40) });

const uid = (req: any): number => req.user.id;
const profileId = async (userId: number): Promise<number | null> =>
  (await query('SELECT id FROM profile WHERE user_id=$1', [userId])).rows[0]?.id ?? null;

r.get('/projects', async (req, res) => {
  const pid = await profileId(uid(req));
  if (!pid) return res.json({ projects: [] });
  const { rows } = await query('SELECT id, title, description, url FROM project WHERE profile_id=$1 ORDER BY position, id', [pid]);
  res.json({ projects: rows });
});

r.post('/projects', async (req, res) => {
  const parsed = projectSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Invalid project' });
  const pid = await profileId(uid(req));
  if (!pid) return res.status(400).json({ error: 'Create your profile first' });
  const d = parsed.data;
  const count = (await query('SELECT COUNT(*)::int AS n FROM project WHERE profile_id=$1', [pid])).rows[0].n;
  if (count >= 12) return res.status(400).json({ error: 'Project limit reached (12)' });
  const { rows } = await query(
    'INSERT INTO project (profile_id, title, description, url, position) VALUES ($1,$2,$3,$4,$5) RETURNING id, title, description, url',
    [pid, d.title, d.description || null, d.url || null, count]);
  res.status(201).json({ project: rows[0] });
});

// Pull the user's most-starred public GitHub repos in as projects (skips ones already listed).
r.post('/projects/import-github', async (req, res) => {
  const row = (await query('SELECT id, github_username FROM profile WHERE user_id=$1', [uid(req)])).rows[0];
  if (!row?.github_username) return res.status(400).json({ error: 'Link your GitHub username first' });
  let repos;
  try { repos = await fetchGithubRepos(row.github_username); }
  catch (e: any) { return res.status(502).json({ error: 'Could not reach GitHub' }); }
  const existing = new Set((await query('SELECT lower(title) AS t FROM project WHERE profile_id=$1', [row.id])).rows.map((x) => x.t));
  let count = (await query('SELECT COUNT(*)::int AS n FROM project WHERE profile_id=$1', [row.id])).rows[0].n;
  let added = 0;
  for (const repo of repos) {
    if (count >= 12 || added >= 6) break;
    if (existing.has(repo.title.toLowerCase())) continue;
    await query('INSERT INTO project (profile_id, title, description, url, position) VALUES ($1,$2,$3,$4,$5)',
      [row.id, repo.title, repo.description, repo.url, count]);
    count++; added++;
  }
  res.json({ added });
});

r.put('/projects/:id', async (req, res) => {
  const parsed = projectSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Invalid project' });
  const d = parsed.data;
  const { rows } = await query(
    `UPDATE project SET title=$1, description=$2, url=$3
     WHERE id=$4 AND profile_id=(SELECT id FROM profile WHERE user_id=$5)
     RETURNING id, title, description, url`,
    [d.title, d.description || null, d.url || null, Number(req.params.id), uid(req)]);
  if (!rows[0]) return res.status(404).json({ error: 'Project not found' });
  res.json({ project: rows[0] });
});

r.delete('/projects/:id', async (req, res) => {
  const { rowCount } = await query(
    'DELETE FROM project WHERE id=$1 AND profile_id=(SELECT id FROM profile WHERE user_id=$2)',
    [Number(req.params.id), uid(req)]);
  if (!rowCount) return res.status(404).json({ error: 'Project not found' });
  res.json({ ok: true });
});

r.get('/badges', async (req, res) => {
  const pid = await profileId(uid(req));
  if (!pid) return res.json({ badges: [] });
  const { rows } = await query('SELECT id, label, source FROM badge WHERE profile_id=$1 ORDER BY awarded_at DESC, id DESC', [pid]);
  res.json({ badges: rows });
});

r.post('/badges', async (req, res) => {
  const parsed = badgeSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Invalid badge' });
  const pid = await profileId(uid(req));
  if (!pid) return res.status(400).json({ error: 'Create your profile first' });
  const count = (await query('SELECT COUNT(*)::int AS n FROM badge WHERE profile_id=$1', [pid])).rows[0].n;
  if (count >= 20) return res.status(400).json({ error: 'Badge limit reached (20)' });
  const { rows } = await query("INSERT INTO badge (profile_id, label, source) VALUES ($1,$2,'manual') RETURNING id, label, source", [pid, parsed.data.label]);
  res.status(201).json({ badge: rows[0] });
});

r.delete('/badges/:id', async (req, res) => {
  const { rowCount } = await query(
    'DELETE FROM badge WHERE id=$1 AND profile_id=(SELECT id FROM profile WHERE user_id=$2)',
    [Number(req.params.id), uid(req)]);
  if (!rowCount) return res.status(404).json({ error: 'Badge not found' });
  res.json({ ok: true });
});

export default r;
