import express, { Router } from 'express';
import { query } from '../db.js';
import rateLimit from 'express-rate-limit';
import { requireAuth } from '../middleware/requireAuth.js';
import { parseResume, ResumeParseError } from '../resume/parse.js';
import { applyExtraction } from '../resume/apply.js';

const r = Router();

// Every parse is a paid model call, so keep it tight per client.
const parseLimiter = rateLimit({ windowMs: 10 * 60_000, limit: 5, standardHeaders: true, legacyHeaders: false });

// Reads the stored resume with the configured AI service and fills in the whole portfolio from it.
r.post('/resume/extract', requireAuth, parseLimiter, async (req, res) => {
  const pid = await profileIdFor((req.user as any).id);
  if (!pid) return res.status(409).json({ error: 'Save your profile first' });
  const { rows } = await query('SELECT content FROM resume WHERE profile_id=$1', [pid]);
  if (!rows[0]) return res.status(409).json({ error: 'Upload a resume PDF first' });
  try {
    const parsed = await parseResume(rows[0].content as Buffer);
    res.json({ summary: await applyExtraction(pid, parsed) });
  } catch (e) {
    if (e instanceof ResumeParseError) return res.status(e.status).json({ error: e.message });
    throw e;
  }
});
const MAX_BYTES = 5 * 1024 * 1024;

async function profileIdFor(userId: number): Promise<number | null> {
  const { rows } = await query('SELECT id FROM profile WHERE user_id=$1', [userId]);
  return rows[0]?.id ?? null;
}

// Metadata for the signed-in user's own resume
r.get('/resume', requireAuth, async (req, res) => {
  const pid = await profileIdFor((req.user as any).id);
  if (!pid) return res.json({ resume: null });
  const { rows } = await query('SELECT filename, size_bytes, uploaded_at FROM resume WHERE profile_id=$1', [pid]);
  res.json({ resume: rows[0] ?? null });
});

// Upload: raw PDF bytes in the body, original name in ?filename=
r.put('/resume', requireAuth, express.raw({ type: 'application/pdf', limit: MAX_BYTES }), async (req, res) => {
  const pid = await profileIdFor((req.user as any).id);
  if (!pid) return res.status(409).json({ error: 'Save your profile first' });
  const body = req.body as Buffer;
  if (!Buffer.isBuffer(body) || body.length === 0) return res.status(400).json({ error: 'Upload a PDF file' });
  if (body.subarray(0, 5).toString('latin1') !== '%PDF-') return res.status(400).json({ error: 'That file is not a valid PDF' });
  const name = String(req.query.filename ?? 'resume.pdf').replace(/[^\w.\- ]/g, '_').slice(0, 100) || 'resume.pdf';
  const { rows } = await query(
    `INSERT INTO resume (profile_id, filename, content, size_bytes) VALUES ($1,$2,$3,$4)
     ON CONFLICT (profile_id) DO UPDATE SET filename=EXCLUDED.filename, content=EXCLUDED.content,
       size_bytes=EXCLUDED.size_bytes, uploaded_at=now()
     RETURNING filename, size_bytes, uploaded_at`,
    [pid, name, body, body.length]);
  res.json({ resume: rows[0] });
});

r.delete('/resume', requireAuth, async (req, res) => {
  const pid = await profileIdFor((req.user as any).id);
  await query('DELETE FROM resume WHERE profile_id=$1', [pid]);
  res.json({ ok: true });
});

// Public download, only for public profiles
r.get('/u/:username/resume', async (req, res) => {
  const { rows } = await query(
    `SELECT r.filename, r.content FROM resume r JOIN profile p ON p.id=r.profile_id
     WHERE p.username=$1 AND p.is_public`, [req.params.username]);
  if (!rows[0]) return res.status(404).json({ error: 'Resume not found' });
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `inline; filename="${rows[0].filename}"`);
  res.send(rows[0].content);
});

export default r;
