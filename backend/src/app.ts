import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import session from 'express-session';
import connectPgSimple from 'connect-pg-simple';
import passport from 'passport';
import rateLimit from 'express-rate-limit';
import { config } from './config.js';
import { pool } from './db.js';
import { setupAuth } from './auth.js';
import { bearerToSessionCookie } from './middleware/mobileAuth.js';
import { trustProxySetting, logProxyChain } from './trustProxy.js';
import authRoutes from './routes/auth.js';
import profileRoutes from './routes/profile.js';
import syncRoutes from './routes/sync.js';
import projectRoutes from './routes/projects.js';
import resumeRoutes from './routes/resume.js';
import exploreRoutes from './routes/explore.js';
import imageRoutes from './routes/images.js';
import portfolioRoutes from './routes/portfolio.js';
import accountRoutes from './routes/account.js';
import ogRoutes from './routes/og.js';
import { frontendRouter } from './staticFiles.js';

// backend/src (dev) and backend/dist (built) are both two levels below the repo root.
const defaultDist = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'frontend', 'dist');

export function createApp() {
  const app = express();
  const PgStore = connectPgSimple(session);
  setupAuth();

  app.set('trust proxy', trustProxySetting()); // so req.ip (and so every rate limit) is the visitor
  if (config.isProd) app.use('/api', logProxyChain());
  app.use(helmet({
    contentSecurityPolicy: {
      directives: {
        // Google profile photos come from googleusercontent.com; the QR code and PNG export use data:/blob: URLs.
        'img-src': ["'self'", 'data:', 'blob:', 'https:'],
        // Google Fonts stylesheet and font files; html-to-image fetches them again to embed in the PNG.
        'style-src': ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
        'font-src': ["'self'", 'data:', 'https://fonts.gstatic.com'],
        'connect-src': ["'self'", 'https://fonts.googleapis.com', 'https://fonts.gstatic.com'],
      },
    },
  }));
  app.use(cors({ origin: config.clientUrl, credentials: true }));
  app.use(express.json({ limit: '100kb' }));
  app.use('/api', rateLimit({
    windowMs: 60_000, limit: 120, standardHeaders: true, legacyHeaders: false,
    // The stock picture/banner files are static and cached; the account picker loads 16 of them at once.
    skip: (req) => req.method === 'GET' && req.path.startsWith('/presets/'),
  }));
  app.use(bearerToSessionCookie); // mobile app: Authorization: Bearer <token> -> session cookie
  app.use(session({
    store: new PgStore({ pool, createTableIfMissing: true }),
    secret: config.sessionSecret,
    resave: false,
    saveUninitialized: false,
    cookie: { httpOnly: true, sameSite: 'lax', secure: config.isProd, maxAge: 7 * 24 * 3600 * 1000 },
  }));
  app.use(passport.initialize());
  app.use(passport.session());

  // API answers can depend on who is signed in (a private card, the owner's own data), so by default no
  // shared cache (CDN, proxy) may store them and the browser re-checks each time. Routes whose answers
  // are public (stock pictures, public profile pictures, the share image) set their own Cache-Control.
  app.use('/api', (_req, res, next) => { res.setHeader('Cache-Control', 'private, no-cache'); next(); });

  app.get('/api/health', (_req, res) => res.json({ ok: true }));
  app.use('/api/auth', authRoutes);
  app.use('/api', profileRoutes);
  app.use('/api', syncRoutes);
  app.use('/api', projectRoutes);
  app.use('/api', resumeRoutes);
  app.use('/api', exploreRoutes);
  app.use('/api', imageRoutes);
  app.use('/api', portfolioRoutes);
  app.use('/api', accountRoutes);
  app.use(ogRoutes);
  app.use('/api', (_req, res) => res.status(404).json({ error: 'Not found' }));

  // The built React app. Every non-API GET falls back to index.html so client-side routes like /p/name work.
  const dist = config.frontendDist || defaultDist;
  if (fs.existsSync(path.join(dist, 'index.html'))) {
    app.use(frontendRouter(dist)); // hashed build files cached for a year, index.html always re-checked
  } else if (config.isProd) {
    console.warn(`frontend build not found at ${dist}: only the API is served`);
  }

  app.use((err: any, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    if (err?.type === 'entity.too.large') {
      // The limit of the parser that refused it: 1 MB / 2 MB for images, 5 MB for a resume.
      const mb = err.limit >= 1024 * 1024 ? ` (max ${Math.round(err.limit / 1024 / 1024)} MB)` : '';
      return res.status(413).json({ error: `File is too large${mb}` });
    }
    if (err?.type === 'entity.parse.failed') return res.status(400).json({ error: 'Request body is not valid JSON' });
    // Postgres rejected the input itself (e.g. a NUL byte or a malformed number), not a server fault.
    if (err?.code === '22021' || err?.code === '22P02') return res.status(400).json({ error: 'Invalid input' });
    console.error(err);
    res.status(500).json({ error: 'Internal server error' });
  });
  return app;
}
