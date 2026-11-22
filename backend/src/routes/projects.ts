import { Router } from 'express';
import { z } from 'zod';
import { query } from '../db.js';
import { requireAuth } from '../middleware/requireAuth.js';
import { fetchReadmeFeatures } from '../sync/readme.js';

const r = Router();

// Only http(s) links: the card renders this as an href, so block javascript: etc.
const httpUrl = z.string().max(300).url().refine((u) => /^https?:\/\//i.test(u), 'URL must start with http(s)://');

const projectSchema = z.object({
  title: z.string().trim().min(1).max(100),
  description: z.string().trim().max(500).optional().nullable(),
  url: httpUrl.optional().nullable(),
  // Hand-written features win over the README; send [] / omit to auto-detect from the README.
  features: z.array(z.string().trim().min(1).max(90)).max(4).optional(),
});

const MAX_PROJECTS = 20;

async function profileIdFor(userId: number): Promise<number | null> {
  const { rows } = await query('SELECT id FROM profile WHERE user_id=$1', [userId]);
  return rows[0]?.id ?? null;
}

r.get('/projects', requireAuth, async (req, res) => {
  const pid = await profileIdFor((req.user as any).id);
  if (!pid) return res.json({ projects: [] });
  const { rows } = await query(
    'SELECT id, title, description, url, features FROM project WHERE profile_id=$1 ORDER BY position, id', [pid]);
  res.json({ projects: rows });
});

r.post('/projects', requireAuth, async (req, res) => {
  const parsed = projectSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Invalid project: title is required and the link must be an http(s) URL' });
  const pid = await profileIdFor((req.user as any).id);
  if (!pid) return res.status(409).json({ error: 'Save your profile first' });
  const count = await query('SELECT count(*)::int AS n FROM project WHERE profile_id=$1', [pid]);
  if (count.rows[0].n >= MAX_PROJECTS) return res.status(409).json({ error: `Limit of ${MAX_PROJECTS} projects reached` });
  const d = parsed.data;
  const features = d.features?.length ? d.features : await fetchReadmeFeatures(d.url);
  const { rows } = await query(
    `INSERT INTO project (profile_id, title, description, url, features, position)
     VALUES ($1,$2,$3,$4,$5,(SELECT COALESCE(MAX(position)+1,0) FROM project WHERE profile_id=$1))
     RETURNING id, title, description, url, features`,
    [pid, d.title, d.description || null, d.url || null, JSON.stringify(features)]);
  res.status(201).json({ project: rows[0] });
});

r.put('/projects/:id', requireAuth, async (req, res) => {
  const id = Number(req.params.id);
  const parsed = projectSchema.safeParse(req.body);
  if (!Number.isInteger(id) || !parsed.success) return res.status(400).json({ error: 'Invalid project: title is required and the link must be an http(s) URL' });
  const pid = await profileIdFor((req.user as any).id);
  const d = parsed.data;
  const features = d.features?.length ? d.features : await fetchReadmeFeatures(d.url);
  const { rows } = await query(
    `UPDATE project SET title=$1, description=$2, url=$3, features=$4 WHERE id=$5 AND profile_id=$6
     RETURNING id, title, description, url, features`,
    [d.title, d.description || null, d.url || null, JSON.stringify(features), id, pid]);
  if (!rows[0]) return res.status(404).json({ error: 'Project not found' });
  res.json({ project: rows[0] });
});

r.delete('/projects/:id', requireAuth, async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) return res.status(400).json({ error: 'Invalid project id' });
  const pid = await profileIdFor((req.user as any).id);
  const { rowCount } = await query('DELETE FROM project WHERE id=$1 AND profile_id=$2', [id, pid]);
  if (!rowCount) return res.status(404).json({ error: 'Project not found' });
  res.json({ ok: true });
});

export default r;
