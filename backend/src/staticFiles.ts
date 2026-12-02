import path from 'node:path';
import express from 'express';

// Vite puts every JS/CSS/font/image it bundles in dist/assets with a content hash in the file name
// (index-3fa9c1.js), so a file under that name never changes. Browsers may keep those for a year.
// Everything else (index.html, favicon.svg) keeps its name across deploys and must be re-checked,
// or a visitor could keep an old index.html that points at asset files the new deploy no longer has.
export const HASHED_ASSETS = 'public, max-age=31536000, immutable';
export const REVALIDATE = 'no-cache'; // may be stored, but asked about every time (a cheap 304 when unchanged)
const OTHER_PUBLIC_FILES = 'public, max-age=3600';

/** Serves the built React app from `dist`. Every non-API GET that is not a file gets index.html. */
export function frontendRouter(dist: string) {
  const r = express.Router();
  r.use('/assets', express.static(path.join(dist, 'assets'), { index: false, immutable: true, maxAge: '1y' }));
  // A missing /assets/... file (an old hash) is a plain 404, never index.html served as JavaScript.
  r.use('/assets', (_req, res) => { res.setHeader('Cache-Control', REVALIDATE); res.status(404).end(); });
  r.use(express.static(dist, {
    index: false,
    setHeaders: (res, file) => {
      res.setHeader('Cache-Control', file.endsWith('.html') ? REVALIDATE : OTHER_PUBLIC_FILES);
    },
  }));
  r.get(/^(?!\/api\/).*/, (_req, res) => {
    res.setHeader('Cache-Control', REVALIDATE);
    res.sendFile(path.join(dist, 'index.html'));
  });
  return r;
}
