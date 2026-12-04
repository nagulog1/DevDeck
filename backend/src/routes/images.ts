import express, { Router } from 'express';
import { query } from '../db.js';
import { requireAuth } from '../middleware/requireAuth.js';
import { USERNAME } from './profile.js';
import { PRESETS, PRESET_DIR, isPreset, presetFile } from '../presets.js';
import { stripImageMetadata, type ImageMime } from '../imageClean.js';

const r = Router();
const LIMITS = { avatar: 1024 * 1024, banner: 2 * 1024 * 1024 } as const;
type Kind = keyof typeof LIMITS;
const isKind = (k: unknown): k is Kind => k === 'avatar' || k === 'banner';
// Column names are never built from request input, even after isKind().
const PRESET_COLUMN = { avatar: 'avatar_preset', banner: 'banner_preset' } as const satisfies Record<Kind, string>;

/** Detect PNG / JPEG / WebP by magic bytes (never trust the declared content type). */
function sniffMime(b: Buffer): ImageMime | null {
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
  // Never publish the original bytes: a phone photo's EXIF can include where it was taken.
  let clean: Buffer;
  try {
    clean = await stripImageMetadata(body, mime);
  } catch {
    return res.status(400).json({ error: 'That image could not be read. Try saving it again as PNG or JPEG.' });
  }
  await query(
    `INSERT INTO profile_image (profile_id, kind, mime, content) VALUES ($1,$2,$3,$4)
     ON CONFLICT (profile_id, kind) DO UPDATE SET mime=EXCLUDED.mime, content=EXCLUDED.content, updated_at=now()`,
    [pid, kind, mime, clean]);
  // An upload replaces a stock image picked earlier.
  await query(`UPDATE profile SET ${PRESET_COLUMN[kind]}=NULL WHERE id=$1`, [pid]);
  res.json({ ok: true });
});

r.delete('/profile/image/:kind', requireAuth, async (req, res) => {
  const kind: unknown = req.params.kind;
  if (!isKind(kind)) return res.status(400).json({ error: 'Unknown image type' });
  const pid = await profileIdFor((req.user as any).id);
  await query('DELETE FROM profile_image WHERE profile_id=$1 AND kind=$2', [pid, kind]);
  await query(`UPDATE profile SET ${PRESET_COLUMN[kind]}=NULL WHERE id=$1`, [pid]); // "Remove" clears a stock pick too
  res.json({ ok: true });
});

// The stock profile pictures and banners, and the files themselves (they never change once shipped).
r.get('/presets', (_req, res) => res.json(PRESETS));
r.use('/presets', express.static(PRESET_DIR, { maxAge: '7d', index: false }));

// Pick a stock image (or { id: null } to go back to none). Replaces an uploaded image of the same kind.
r.put('/profile/preset/:kind', requireAuth, async (req, res) => {
  const kind: unknown = req.params.kind;
  if (!isKind(kind)) return res.status(400).json({ error: 'Unknown image type' });
  const id = req.body?.id ?? null;
  if (id !== null && !isPreset(kind, id)) return res.status(400).json({ error: 'Unknown picture' });
  const pid = await profileIdFor((req.user as any).id);
  if (!pid) return res.status(409).json({ error: 'Save your profile first' });
  await query(`UPDATE profile SET ${PRESET_COLUMN[kind]}=$1, updated_at=now() WHERE id=$2`, [id, pid]);
  if (id) await query('DELETE FROM profile_image WHERE profile_id=$1 AND kind=$2', [pid, kind]);
  res.json({ ok: true, id });
});

// Public profiles' images, plus the owner's own while their profile is private.
r.get('/u/:username/image/:kind', async (req, res) => {
  if (!isKind(req.params.kind) || !USERNAME.test(req.params.username)) return res.status(404).end();
  const kind = req.params.kind as Kind;
  // The upload if there is one, otherwise the stock image the user picked.
  const { rows } = await query(
    `SELECT i.mime, i.content, p.is_public, p.${PRESET_COLUMN[kind]} AS preset
     FROM profile p LEFT JOIN profile_image i ON i.profile_id=p.id AND i.kind=$2
     WHERE p.username=$1 AND (p.is_public OR p.user_id=$3)`,
    [req.params.username, kind, (req.user as any)?.id ?? null]);
  const row = rows[0];
  const file = row && !row.content ? presetFile(kind, row.preset) : null;
  if (!row || (!row.content && !file)) return res.status(404).end();
  res.setHeader('Cache-Control', row.is_public ? 'public, max-age=300' : 'private, no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
  if (file) return res.type('image/webp').sendFile(file);
  res.setHeader('Content-Type', row.mime);
  res.send(row.content);
});

export default r;
