import { Router } from 'express';
import { Resvg } from '@resvg/resvg-js';
import { query } from '../db.js';
import rateLimit from 'express-rate-limit';
import { config } from '../config.js';
import { USERNAME } from './profile.js';

const r = Router();

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
const clip = (s: string, n: number) => (s.length > n ? s.slice(0, n - 1) + '…' : s);

async function loadCard(username: string) {
  const { rows } = await query(
    `SELECT p.id, p.username, p.headline, u.name FROM profile p JOIN app_user u ON u.id=p.user_id
     WHERE p.username=$1 AND p.is_public`, [username]);
  if (!rows[0]) return null;
  const stats = await query('SELECT platform, data FROM platform_stat WHERE profile_id=$1', [rows[0].id]);
  const by = Object.fromEntries(stats.rows.map((s) => [s.platform, s.data]));
  const cols: { n: string; label: string }[] = [];
  if (by.github) cols.push({ n: String(by.github.publicRepos), label: 'GITHUB REPOS' });
  if (by.leetcode) cols.push({ n: String(by.leetcode.solved), label: 'LEETCODE SOLVED' });
  if (by.codeforces) cols.push({ n: String(by.codeforces.rating ?? '--'), label: 'CODEFORCES' });
  return { ...rows[0], cols };
}

function svgFor(c: NonNullable<Awaited<ReturnType<typeof loadCard>>>): string {
  const stats = c.cols.slice(0, 3).map((s: { n: string; label: string }, i: number) => `
    <text x="${80 + i * 340}" y="470" font-size="96" font-weight="700" fill="#111">${esc(s.n)}</text>
    <text x="${80 + i * 340}" y="510" font-size="22" letter-spacing="2" fill="#777">${esc(s.label)}</text>`).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" font-family="Arial, Helvetica, sans-serif">
  <rect width="1200" height="630" fill="#f4f2ee"/>
  <text x="80" y="90" font-size="26" letter-spacing="3" fill="#111">DEVDECK PASS</text>
  <text x="1120" y="90" font-size="26" text-anchor="end" fill="#777">@${esc(c.username)}</text>
  <line x1="80" y1="120" x2="1120" y2="120" stroke="#d8d4cc"/>
  <text x="80" y="230" font-size="84" font-weight="700" fill="#111">${esc(clip(c.name, 26))}</text>
  <text x="80" y="290" font-size="32" fill="#555">${esc(clip(c.headline ?? '', 60))}</text>
  ${stats}
</svg>`;
}

// Rendering takes over a second of CPU and blocks the server while it runs, so finished images are
// kept in memory (keyed by what is drawn, so edits show up straight away) and requests are limited.
const MAX_CACHED = 200;
const pngCache = new Map<string, Buffer>();
const ogLimiter = rateLimit({ windowMs: 60_000, limit: 20, standardHeaders: true, legacyHeaders: false });

function renderPng(svg: string): Buffer {
  const hit = pngCache.get(svg);
  if (hit) { pngCache.delete(svg); pngCache.set(svg, hit); return hit; } // most recently used goes last
  const png = new Resvg(svg, { font: { loadSystemFonts: true, defaultFontFamily: 'Arial' } }).render().asPng();
  pngCache.set(svg, png);
  if (pngCache.size > MAX_CACHED) pngCache.delete(pngCache.keys().next().value!);
  return png;
}

r.get('/api/u/:username/og.png', ogLimiter, async (req, res) => {
  if (!USERNAME.test(String(req.params.username))) return res.status(404).end();
  const card = await loadCard(String(req.params.username));
  if (!card) return res.status(404).end();
  const png = renderPng(svgFor(card));
  res.setHeader('Content-Type', 'image/png');
  res.setHeader('Cache-Control', 'public, max-age=900');
  res.send(png);
});

// Share link: crawlers read the Open Graph tags; people are forwarded to the real card.
r.get('/api/share/:username', ogLimiter, async (req, res) => {
  if (!USERNAME.test(String(req.params.username))) return res.status(404).send('Not found');
  const card = await loadCard(String(req.params.username));
  if (!card) return res.status(404).send('Not found');
  // Never the Host header: a spoofed one could poison cached link previews.
  const origin = config.clientUrl;
  const target = `${config.clientUrl}/u/${encodeURIComponent(card.username)}`;
  const title = `${card.name} on DevDeck`;
  const desc = card.headline || 'Developer profile card';
  res.type('html').send(`<!doctype html><html><head><meta charset="utf-8"><title>${esc(title)}</title>
<meta property="og:type" content="profile"><meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:image" content="${esc(origin)}/api/u/${encodeURIComponent(card.username)}/og.png">
<meta property="og:url" content="${esc(target)}"><meta name="twitter:card" content="summary_large_image">
<meta http-equiv="refresh" content="0; url=${esc(target)}"></head><body><a href="${esc(target)}">${esc(title)}</a></body></html>`);
});

export default r;
