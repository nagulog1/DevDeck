// Draws the stock profile pictures and banners users can pick from, in devdeck's own look
// (paper, ink, orange), and writes them as WebP files to backend/presets/.
// Run from backend/: `node scripts/make-presets.mjs` (needs ImageMagick's `convert` for PNG -> WebP).
// The images are original artwork made here, so there is no third-party licence to track.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { Resvg } from '@resvg/resvg-js';

const OUT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'presets');
const C = { ink: '#0e0e0e', paper: '#f4f3ef', ticket: '#fbfaf7', accent: '#ff4d1c', deep: '#c4380f', tint: '#ffd2c2', line: '#cfcdc6', grey: '#77756f', sand: '#ece9e1' };

// Small seeded random so every run draws the same pictures.
function rng(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 2 ** 32; }; }

const svg = (w, h, body) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${body}</svg>`;
const A = (body, bg) => svg(256, 256, `<rect width="256" height="256" fill="${bg}"/>${body}`);

// ---------- profile pictures (256 x 256, safe inside the circle crop) ----------
const avatars = {
  terminal: A(`
    <rect x="70" y="58" width="128" height="150" rx="18" transform="rotate(12 134 133)" fill="${C.ink}" opacity="0.18"/>
    <rect x="58" y="62" width="140" height="132" rx="20" fill="${C.ink}"/>
    <path d="M86 108l22 18-22 18" fill="none" stroke="${C.paper}" stroke-width="11" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M124 150h40" stroke="${C.paper}" stroke-width="11" stroke-linecap="round"/>`, C.accent),
  robot: A(`
    <path d="M128 52v22" stroke="${C.ink}" stroke-width="7" stroke-linecap="round"/><circle cx="128" cy="48" r="10" fill="${C.accent}" stroke="${C.ink}" stroke-width="5"/>
    <rect x="56" y="110" width="16" height="44" rx="6" fill="${C.ink}"/><rect x="184" y="110" width="16" height="44" rx="6" fill="${C.ink}"/>
    <rect x="68" y="76" width="120" height="112" rx="22" fill="${C.ticket}" stroke="${C.ink}" stroke-width="7"/>
    <circle cx="104" cy="120" r="14" fill="${C.accent}" stroke="${C.ink}" stroke-width="5"/><circle cx="152" cy="120" r="14" fill="${C.accent}" stroke="${C.ink}" stroke-width="5"/>
    <rect x="96" y="152" width="64" height="16" rx="5" fill="${C.ink}"/>
    <path d="M112 152v16M128 152v16M144 152v16" stroke="${C.ticket}" stroke-width="3"/>`, C.paper),
  cat: A(`
    <path d="M62 120L72 50l52 40z" fill="${C.ink}"/><path d="M194 120L184 50l-52 40z" fill="${C.ink}"/>
    <path d="M78 94L80 72l20 16z" fill="${C.accent}"/><path d="M178 94l-2-22-20 16z" fill="${C.accent}"/>
    <ellipse cx="128" cy="138" rx="74" ry="66" fill="${C.ink}"/>
    <path d="M90 128q12-12 24 0" fill="none" stroke="${C.paper}" stroke-width="7" stroke-linecap="round"/>
    <path d="M142 128q12-12 24 0" fill="none" stroke="${C.paper}" stroke-width="7" stroke-linecap="round"/>
    <path d="M120 150h16l-8 10z" fill="${C.accent}"/>
    <path d="M128 160q-6 12-18 8M128 160q6 12 18 8" fill="none" stroke="${C.paper}" stroke-width="4" stroke-linecap="round"/>
    <path d="M50 150h34M52 166l32-6M206 150h-34M204 166l-32-6" stroke="${C.paper}" stroke-width="3" stroke-linecap="round" opacity="0.7"/>`, C.tint),
  astronaut: A(`
    <circle cx="128" cy="132" r="80" fill="${C.paper}"/>
    <rect x="70" y="92" width="116" height="76" rx="34" fill="${C.accent}"/>
    <path d="M90 116q10-14 28-16" fill="none" stroke="${C.ticket}" stroke-width="8" stroke-linecap="round" opacity="0.9"/>
    <circle cx="164" cy="146" r="5" fill="${C.ticket}" opacity="0.8"/>
    <rect x="114" y="38" width="28" height="18" rx="6" fill="${C.paper}"/>
    <circle cx="44" cy="54" r="4" fill="${C.paper}"/><circle cx="214" cy="70" r="3" fill="${C.paper}"/><circle cx="206" cy="214" r="4" fill="${C.accent}"/><circle cx="40" cy="196" r="3" fill="${C.paper}"/>`, C.ink),
  duck: A(`
    <ellipse cx="128" cy="210" rx="98" ry="14" fill="${C.ink}" opacity="0.12"/>
    <path d="M52 168q0-50 60-50h40q50 0 56 30 6 44-46 54H92q-40 0-40-34z" fill="${C.accent}"/>
    <circle cx="110" cy="96" r="44" fill="${C.accent}"/>
    <path d="M146 98q30-4 38 8-10 14-38 10z" fill="${C.ink}"/>
    <circle cx="118" cy="86" r="8" fill="${C.ink}"/><circle cx="121" cy="83" r="2.5" fill="${C.ticket}"/>
    <path d="M100 160q24 22 60 4" fill="none" stroke="${C.deep}" stroke-width="7" stroke-linecap="round"/>`, C.paper),
  fox: A(`
    <path d="M48 64l40 30-14 34z" fill="${C.accent}"/><path d="M208 64l-40 30 14 34z" fill="${C.accent}"/>
    <path d="M58 84l18 14-6 16z" fill="${C.ink}"/><path d="M198 84l-18 14 6 16z" fill="${C.ink}"/>
    <path d="M64 104q64-40 128 0l-10 46-54 58-54-58z" fill="${C.accent}"/>
    <path d="M64 104q30 14 44 52l20 52-54-58z" fill="${C.paper}"/><path d="M192 104q-30 14-44 52l-20 52 54-58z" fill="${C.paper}"/>
    <circle cx="102" cy="130" r="8" fill="${C.ink}"/><circle cx="154" cy="130" r="8" fill="${C.ink}"/>
    <path d="M118 192h20l-10 12z" fill="${C.ink}"/>`, C.ink),
  owl: A(`
    <path d="M64 92L60 54l34 22zM192 92l4-38-34 22z" fill="${C.ink}"/>
    <rect x="58" y="66" width="140" height="160" rx="70" fill="${C.ink}"/>
    <circle cx="100" cy="124" r="30" fill="${C.paper}"/><circle cx="156" cy="124" r="30" fill="${C.paper}"/>
    <circle cx="104" cy="126" r="12" fill="${C.ink}"/><circle cx="152" cy="126" r="12" fill="${C.ink}"/>
    <circle cx="108" cy="121" r="3.5" fill="${C.paper}"/><circle cx="156" cy="121" r="3.5" fill="${C.paper}"/>
    <path d="M120 154h16l-8 16z" fill="${C.tint}"/>
    <path d="M96 196q10 8 20 0M120 204q8 8 16 0M140 196q10 8 20 0" fill="none" stroke="${C.grey}" stroke-width="4" stroke-linecap="round"/>`, C.accent),
  pixel: (() => {
    // A symmetric 5 x 5 "identicon" face.
    const on = ['01110', '11011', '11111', '10101', '01010'];
    let b = '';
    on.forEach((row, y) => [...row].forEach((v, x) => {
      if (v === '1') b += `<rect x="${48 + x * 32}" y="${48 + y * 32}" width="30" height="30" rx="4" fill="${y === 1 && (x === 0 || x === 4) ? C.accent : C.ink}"/>`;
    }));
    b += `<rect x="112" y="80" width="30" height="30" rx="4" fill="${C.accent}"/>`;
    return A(b, C.sand);
  })(),
};

// ---------- banners (1500 x 500, 3:1; the card crops a wide middle strip) ----------
const W = 1500, H = 500;
const B = (body, bg) => svg(W, H, `<rect width="${W}" height="${H}" fill="${bg}"/>${body}`);

function dotsChart() {
  let b = '';
  for (let x = 30; x < W; x += 30) for (let y = 30; y < H; y += 30) b += `<circle cx="${x}" cy="${y}" r="2.2" fill="${C.ink}" opacity="0.22"/>`;
  const r = rng(7); const pts = [];
  for (let i = 0, x = 30; x <= W - 30; x += 90, i++) pts.push([x, 400 - i * 16 - Math.round(r() * 90)]);
  b += `<polyline points="${pts.map((p) => p.join(',')).join(' ')}" fill="none" stroke="${C.accent}" stroke-width="6" stroke-linejoin="round" stroke-linecap="round"/>`;
  pts.forEach(([x, y]) => { b += `<circle cx="${x}" cy="${y}" r="9" fill="${C.paper}" stroke="${C.ink}" stroke-width="4"/>`; });
  return B(b, C.paper);
}

function contours() {
  const r = rng(11); let b = '';
  const blob = (cx, cy, rad, wob, phase) => {
    const n = 64; let d = '';
    for (let i = 0; i <= n; i++) {
      const t = (i / n) * Math.PI * 2;
      const k = rad * (1 + wob * Math.sin(3 * t + phase) + wob * 0.6 * Math.cos(5 * t + phase * 1.7));
      d += `${i ? 'L' : 'M'}${(cx + k * Math.cos(t) * 1.6).toFixed(1)},${(cy + k * Math.sin(t)).toFixed(1)}`;
    }
    return d + 'Z';
  };
  for (const [cx, cy, ph] of [[380, 260, r() * 6], [1140, 230, r() * 6]]) {
    for (let i = 1; i <= 14; i++) {
      const hot = i === 6;
      b += `<path d="${blob(cx, cy, i * 26, 0.07 + i * 0.004, ph + i * 0.18)}" fill="none" stroke="${hot ? C.accent : C.ink}" stroke-width="${hot ? 5 : 1.8}" opacity="${hot ? 1 : 0.45}"/>`;
    }
  }
  return B(b, C.ticket);
}

function commits() {
  let b = '';
  const main = 290, feat = 170, fix = 400;
  b += `<path d="M0 ${main}H${W}" stroke="${C.ink}" stroke-width="7"/>`;
  b += `<path d="M260 ${main}C340 ${main} 340 ${feat} 420 ${feat}H900C980 ${feat} 980 ${main} 1060 ${main}" fill="none" stroke="${C.accent}" stroke-width="7"/>`;
  b += `<path d="M620 ${main}C690 ${main} 690 ${fix} 760 ${fix}H1180C1250 ${fix} 1250 ${main} 1320 ${main}" fill="none" stroke="${C.grey}" stroke-width="7"/>`;
  for (const x of [90, 200, 520, 1060, 1420]) b += `<circle cx="${x}" cy="${main}" r="16" fill="${C.paper}" stroke="${C.ink}" stroke-width="7"/>`;
  b += `<circle cx="1320" cy="${main}" r="16" fill="${C.paper}" stroke="${C.ink}" stroke-width="7"/>`;
  for (const x of [480, 620, 760, 880]) b += `<circle cx="${x}" cy="${feat}" r="16" fill="${C.accent}" stroke="${C.ink}" stroke-width="7"/>`;
  for (const x of [840, 980, 1120]) b += `<circle cx="${x}" cy="${fix}" r="16" fill="${C.paper}" stroke="${C.grey}" stroke-width="7"/>`;
  b += `<circle cx="1060" cy="${main}" r="26" fill="none" stroke="${C.accent}" stroke-width="4"/>`;
  return B(b, C.paper);
}

function heatmap() {
  const r = rng(23); let b = '';
  const shades = ['#2a2724', '#5c2a1a', '#93361a', C.deep, C.accent];
  const s = 26, g = 8, cols = Math.ceil(W / (s + g)), rows = Math.ceil(H / (s + g));
  for (let x = 0; x < cols; x++) for (let y = 0; y < rows; y++) {
    const wave = Math.sin(x / 6) * 0.5 + 0.5;
    const v = Math.min(4, Math.floor(r() * 3 + wave * 2.4 - (r() < 0.3 ? 2 : 0)));
    b += `<rect x="${x * (s + g) + 4}" y="${y * (s + g) + 4}" width="${s}" height="${s}" rx="5" fill="${shades[Math.max(0, v)]}"/>`;
  }
  return B(b, C.ink);
}

function code() {
  const r = rng(5); let b = '';
  const colors = [C.grey, C.grey, C.grey, C.accent, C.tint, C.line];
  let indent = 0;
  for (let y = 36, i = 0; y < H - 20; y += 34, i++) {
    b += `<rect x="40" y="${y}" width="26" height="12" rx="3" fill="${C.grey}" opacity="0.35"/>`;
    let x = 110 + indent * 44;
    const parts = 1 + Math.floor(r() * 4);
    for (let p = 0; p < parts; p++) {
      const w = 40 + Math.floor(r() * 180);
      b += `<rect x="${x}" y="${y}" width="${w}" height="14" rx="7" fill="${colors[Math.floor(r() * colors.length)]}" opacity="${0.55 + r() * 0.45}"/>`;
      x += w + 14;
    }
    indent = Math.max(0, Math.min(4, indent + (r() < 0.35 ? 1 : r() < 0.6 ? -1 : 0)));
  }
  b += `<rect x="1020" y="0" width="480" height="${H}" fill="${C.ink}" opacity="0.6"/>`;
  b += `<path d="M1150 200l60 50-60 50" fill="none" stroke="${C.accent}" stroke-width="22" stroke-linecap="round" stroke-linejoin="round"/>`;
  b += `<rect x="1250" y="282" width="110" height="22" rx="4" fill="${C.paper}"/>`;
  return B(b, '#161514');
}

function cards() {
  let b = '';
  for (const [x, rot, fill] of [[820, -16, C.ink], [960, -4, C.paper], [1100, 9, C.ink], [1240, 20, C.paper]]) {
    b += `<g transform="rotate(${rot} ${x + 110} 560)"><rect x="${x}" y="60" width="220" height="300" rx="22" fill="${fill}" stroke="${C.ink}" stroke-width="5"/>`;
    const fg = fill === C.ink ? C.paper : C.ink;
    b += `<path d="M${x + 36} 120l26 20-26 20" fill="none" stroke="${fg}" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/><path d="M${x + 76} 166h34" stroke="${fg}" stroke-width="9" stroke-linecap="round"/>`;
    b += `<rect x="${x + 36}" y="230" width="140" height="10" rx="5" fill="${fg}" opacity="0.4"/><rect x="${x + 36}" y="256" width="96" height="10" rx="5" fill="${fg}" opacity="0.4"/></g>`;
  }
  for (let i = 0; i < 9; i++) b += `<path d="M${-200 + i * 70} ${H}L${200 + i * 70} 0" stroke="${C.ink}" stroke-width="3" opacity="0.12"/>`;
  return B(b, C.accent);
}

function waves() {
  let b = '';
  for (let i = 0; i < 11; i++) {
    const hot = i === 5;
    const y0 = 60 + i * 38, amp = 30 + i * 4, len = 380 + i * 16;
    let d = `M0 ${y0}`;
    for (let x = 0; x <= W; x += 10) d += `L${x} ${(y0 + amp * Math.sin((x / len) * Math.PI * 2 + i * 0.5)).toFixed(1)}`;
    b += `<path d="${d}" fill="none" stroke="${hot ? C.accent : C.ink}" stroke-width="${hot ? 9 : 2.5}" opacity="${hot ? 1 : 0.55}"/>`;
  }
  return B(b, C.paper);
}

function bauhaus() {
  let b = '';
  b += `<path d="M0 500A250 250 0 0 1 500 500z" fill="${C.ink}"/>`;
  b += `<circle cx="640" cy="170" r="110" fill="${C.accent}"/>`;
  b += `<rect x="820" y="0" width="230" height="500" fill="${C.paper}"/>`;
  for (let i = 0; i < 6; i++) b += `<rect x="840" y="${40 + i * 70}" width="190" height="26" fill="${C.ink}"/>`;
  b += `<path d="M1500 0A320 320 0 0 0 1180 320V0z" fill="${C.accent}"/>`;
  b += `<path d="M1180 500L1340 340L1500 500z" fill="${C.ink}"/>`;
  b += `<circle cx="300" cy="140" r="40" fill="none" stroke="${C.ink}" stroke-width="14"/>`;
  b += `<rect x="560" y="360" width="160" height="44" rx="22" fill="${C.ink}"/>`;
  return B(b, C.tint);
}

const banners = { dots: dotsChart(), contours: contours(), commits: commits(), heatmap: heatmap(), code: code(), cards: cards(), waves: waves(), shapes: bauhaus() };

fs.mkdirSync(path.join(OUT, 'avatar'), { recursive: true });
fs.mkdirSync(path.join(OUT, 'banner'), { recursive: true });
const write = (kind, id, svgText, quality) => {
  const png = path.join(OUT, kind, `${id}.png`);
  fs.writeFileSync(png, new Resvg(svgText).render().asPng());
  execFileSync('convert', [png, '-quality', String(quality), '-define', 'webp:method=6', path.join(OUT, kind, `${id}.webp`)]);
  fs.unlinkSync(png);
};
for (const [id, s] of Object.entries(avatars)) write('avatar', id, s, 90);
for (const [id, s] of Object.entries(banners)) write('banner', id, s, 86);
console.log(`wrote ${Object.keys(avatars).length} avatars and ${Object.keys(banners).length} banners to ${OUT}`);
