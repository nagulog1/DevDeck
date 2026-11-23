import { Router } from 'express';
import { z } from 'zod';
import { pool, query } from '../db.js';
import { requireAuth } from '../middleware/requireAuth.js';

const r = Router();
const MAX_PER_KIND = 15;
const COLS = 'id, kind, title, org, location, dates, details, url';

// Only http(s) links: writing links are rendered as hrefs on the public card.
const httpUrl = z.string().max(300).url().refine((u) => /^https?:\/\//i.test(u), 'URL must start with http(s)://');
const text = (n: number) => z.string().trim().max(n).optional().nullable();

const itemFields = {
  title: z.string().trim().min(1).max(150),
  org: text(150),
  location: text(100),
  dates: text(40),
  details: z.array(z.string().trim().min(1).max(300)).max(6).optional(),
  url: httpUrl.optional().nullable(),
};
const createSchema = z.object({ kind: z.enum(['education', 'experience', 'writing']), ...itemFields });
const updateSchema = z.object(itemFields);
const metaSchema = z.object({
  status: text(140),
  skills: z.array(z.string().trim().min(1).max(30)).max(30),
});

const BAD = { error: 'Invalid entry: a title is required and links must start with http(s)://' };

async function profileIdFor(userId: number): Promise<number | null> {
  const { rows } = await query('SELECT id FROM profile WHERE user_id=$1', [userId]);
  return rows[0]?.id ?? null;
}

// Everything the signed-in user has entered, for the dashboard editor.
r.get('/portfolio', requireAuth, async (req, res) => {
  const pid = await profileIdFor((req.user as any).id);
  if (!pid) return res.json({ status: null, status_at: null, skills: [], items: [] });
  const [meta, items] = await Promise.all([
    query('SELECT status, status_at, skills FROM profile WHERE id=$1', [pid]),
    query(`SELECT ${COLS} FROM portfolio_item WHERE profile_id=$1 ORDER BY kind, position, id`, [pid]),
  ]);
  res.json({ ...meta.rows[0], items: items.rows });
});

r.put('/portfolio/meta', requireAuth, async (req, res) => {
  const parsed = metaSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Status is up to 140 characters; up to 30 skills of 30 characters each' });
  const pid = await profileIdFor((req.user as any).id);
  if (!pid) return res.status(409).json({ error: 'Save your profile first' });
  const status = parsed.data.status || null;
  const { rows } = await query(
    `UPDATE profile SET status=$1::text,
       status_at = CASE WHEN $1::text IS NULL THEN NULL WHEN $1::text IS DISTINCT FROM status THEN now() ELSE status_at END,
       skills=$2::jsonb
     WHERE id=$3 RETURNING status, status_at, skills`,
    [status, JSON.stringify(parsed.data.skills), pid]);
  res.json(rows[0]);
});

// Applies a reviewed resume import in one transaction. "replace" swaps the sections that were sent;
// otherwise the new entries are added after the existing ones.
const importItem = z.object({ ...itemFields, url: z.undefined().optional() });
const importSchema = z.object({
  replace: z.boolean(),
  skills: z.array(z.string().trim().min(1).max(30)).max(30).optional(),
  education: z.array(importItem).max(MAX_PER_KIND).optional(),
  experience: z.array(importItem).max(MAX_PER_KIND).optional(),
});

r.post('/portfolio/import', requireAuth, async (req, res) => {
  const parsed = importSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'The imported data was not valid' });
  const pid = await profileIdFor((req.user as any).id);
  if (!pid) return res.status(409).json({ error: 'Save your profile first' });
  const d = parsed.data;
  const sections = (['education', 'experience'] as const).filter((k) => d[k]);
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    for (const kind of sections) {
      if (d.replace) await client.query('DELETE FROM portfolio_item WHERE profile_id=$1 AND kind=$2', [pid, kind]);
      const existing = (await client.query('SELECT count(*)::int AS n FROM portfolio_item WHERE profile_id=$1 AND kind=$2', [pid, kind])).rows[0].n;
      const items = d[kind]!;
      if (existing + items.length > MAX_PER_KIND) throw Object.assign(new Error('limit'), { code: 'LIMIT' });
      let pos = existing;
      for (const it of items) {
        await client.query(
          `INSERT INTO portfolio_item (profile_id, kind, title, org, location, dates, details, position)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8)`,
          [pid, kind, it.title, it.org || null, it.location || null, it.dates || null, JSON.stringify(it.details ?? []), pos++]);
      }
    }
    if (d.skills) {
      const cur = (await client.query('SELECT skills FROM profile WHERE id=$1', [pid])).rows[0]?.skills ?? [];
      const merged = d.replace ? d.skills : [...new Set<string>([...cur, ...d.skills])].slice(0, 30);
      await client.query('UPDATE profile SET skills=$1::jsonb WHERE id=$2', [JSON.stringify(merged), pid]);
    }
    await client.query('COMMIT');
    res.json({ ok: true });
  } catch (e: any) {
    await client.query('ROLLBACK');
    if (e?.code === 'LIMIT') return res.status(409).json({ error: `Each section holds up to ${MAX_PER_KIND} entries. Use replace, or delete some first.` });
    throw e;
  } finally {
    client.release();
  }
});

r.post('/portfolio/items', requireAuth, async (req, res) => {
  const parsed = createSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json(BAD);
  const pid = await profileIdFor((req.user as any).id);
  if (!pid) return res.status(409).json({ error: 'Save your profile first' });
  const d = parsed.data;
  const count = await query('SELECT count(*)::int AS n FROM portfolio_item WHERE profile_id=$1 AND kind=$2', [pid, d.kind]);
  if (count.rows[0].n >= MAX_PER_KIND) return res.status(409).json({ error: `Limit of ${MAX_PER_KIND} entries reached` });
  const { rows } = await query(
    `INSERT INTO portfolio_item (profile_id, kind, title, org, location, dates, details, url, position)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,(SELECT COALESCE(MAX(position)+1,0) FROM portfolio_item WHERE profile_id=$1 AND kind=$2))
     RETURNING ${COLS}`,
    [pid, d.kind, d.title, d.org || null, d.location || null, d.dates || null, JSON.stringify(d.details ?? []), d.url || null]);
  res.status(201).json({ item: rows[0] });
});

r.put('/portfolio/items/:id', requireAuth, async (req, res) => {
  const id = Number(req.params.id);
  const parsed = updateSchema.safeParse(req.body);
  if (!Number.isInteger(id) || !parsed.success) return res.status(400).json(BAD);
  const pid = await profileIdFor((req.user as any).id);
  const d = parsed.data;
  const { rows } = await query(
    `UPDATE portfolio_item SET title=$1, org=$2, location=$3, dates=$4, details=$5, url=$6
     WHERE id=$7 AND profile_id=$8 RETURNING ${COLS}`,
    [d.title, d.org || null, d.location || null, d.dates || null, JSON.stringify(d.details ?? []), d.url || null, id, pid]);
  if (!rows[0]) return res.status(404).json({ error: 'Entry not found' });
  res.json({ item: rows[0] });
});

r.delete('/portfolio/items/:id', requireAuth, async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) return res.status(400).json({ error: 'Invalid id' });
  const pid = await profileIdFor((req.user as any).id);
  const { rowCount } = await query('DELETE FROM portfolio_item WHERE id=$1 AND profile_id=$2', [id, pid]);
  if (!rowCount) return res.status(404).json({ error: 'Entry not found' });
  res.json({ ok: true });
});

export default r;
