import express, { Router } from 'express';
import { query } from '../db.js';
import { requireAuth } from '../middleware/requireAuth.js';
import { USERNAME } from './profile.js';

const r = Router();
const LIMITS = { avatar: 1024 * 1024, banner: 2 * 1024 * 1024 } as const;
type Kind = keyof typeof LIMITS;
const isKind = (k: unknown): k is Kind => k === 'avatar' || k === 'banner';

/** Detect PNG / JPEG / WebP by magic bytes (never trust the declared content type). */
function sniffMime(b: Buffer): string | null {
  if (b.length > 8 && b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'image/png';
  if (b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'image/jpeg';
  if (b.length > 12 && b.subarray(0, 4).toString('latin1') === 'RIFF' && b.subarray(8, 12).toString('latin1') === 'WEBP') return 'image/webp';
  return null;
}

async function profileIdFor(userId: number): Promise<number | null> {
  const { rows } = await query('SELECT id FROM profile WHERE user_id=$1', [userId]);
  return rows[0]?.id ?? null;
}

const rawImage = express.raw({ type: ['image/png', 'image/jpeg', 'image/webp'], limit: LIMITS.banner });

r.put('/profile/image/:kind', requireAuth, rawImage, async (req, res) => {
  const kind: unknown = req.params.kind;
  if (!isKind(kind)) return res.status(400).json({ error: 'Unknown image type' });
  const pid = await profileIdFor((req.user as any).id);
  if (!pid) return res.status(409).json({ error: 'Save your profile first' });
  const body = req.body as Buffer;
  if (!Buffer.isBuffer(body) || !body.length) return res.status(400).json({ error: 'Upload a PNG, JPEG or WebP image' });
  if (body.length > LIMITS[kind]) return res.status(413).json({ error: `Image is too large (max ${LIMITS[kind] / 1024 / 1024} MB)` });
  const mime = sniffMime(body);
  if (!mime) return res.status(400).json({ error: 'That file is not a PNG, JPEG or WebP image' });
  await query(
    `INSERT INTO profile_image (profile_id, kind, mime, content) VALUES ($1,$2,$3,$4)
     ON CONFLICT (profile_id, kind) DO UPDATE SET mime=EXCLUDED.mime, content=EXCLUDED.content, updated_at=now()`,
    [pid, kind, mime, body]);
  res.json({ ok: true });
});

r.delete('/profile/image/:kind', requireAuth, async (req, res) => {
  if (!isKind(req.params.kind)) return res.status(400).json({ error: 'Unknown image type' });
  const pid = await profileIdFor((req.user as any).id);
  await query('DELETE FROM profile_image WHERE profile_id=$1 AND kind=$2', [pid, String(req.params.kind)]);
  res.json({ ok: true });
});

// Public profiles' images, plus the owner's own while their profile is private.
r.get('/u/:username/image/:kind', async (req, res) => {
  if (!isKind(req.params.kind) || !USERNAME.test(req.params.username)) return res.status(404).end();
  const { rows } = await query(
    `SELECT i.mime, i.content, p.is_public FROM profile_image i JOIN profile p ON p.id=i.profile_id
     WHERE p.username=$1 AND i.kind=$2 AND (p.is_public OR p.user_id=$3)`,
    [req.params.username, String(req.params.kind), (req.user as any)?.id ?? null]);
  if (!rows[0]) return res.status(404).end();
  res.setHeader('Content-Type', rows[0].mime);
  res.setHeader('Cache-Control', rows[0].is_public ? 'public, max-age=300' : 'private, no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
  res.send(rows[0].content);
});

export default r;
