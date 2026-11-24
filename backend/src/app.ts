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
import authRoutes from './routes/auth.js';
import profileRoutes from './routes/profile.js';
import syncRoutes from './routes/sync.js';
import projectRoutes from './routes/projects.js';
import resumeRoutes from './routes/resume.js';
import exploreRoutes from './routes/explore.js';
import analyticsRoutes from './routes/analytics.js';
import imageRoutes from './routes/images.js';
import portfolioRoutes from './routes/portfolio.js';
import accountRoutes from './routes/account.js';
import ogRoutes from './routes/og.js';

export function createApp() {
  const app = express();
  const PgStore = connectPgSimple(session);
  setupAuth();

  app.set('trust proxy', 1);
  app.use(helmet());
  app.use(cors({ origin: config.clientUrl, credentials: true }));
  app.use(express.json({ limit: '100kb' }));
  app.use('/api', rateLimit({ windowMs: 60_000, limit: 120, standardHeaders: true, legacyHeaders: false }));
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

  app.get('/api/health', (_req, res) => res.json({ ok: true }));
  app.use('/api/auth', authRoutes);
  app.use('/api', profileRoutes);
  app.use('/api', syncRoutes);
  app.use('/api', projectRoutes);
  app.use('/api', resumeRoutes);
  app.use('/api', exploreRoutes);
  app.use('/api', analyticsRoutes);
  app.use('/api', imageRoutes);
  app.use('/api', portfolioRoutes);
  app.use('/api', accountRoutes);
  app.use(ogRoutes);

  app.use((err: any, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    if (err?.type === 'entity.too.large') return res.status(413).json({ error: 'File is too large (max 5 MB)' });
    console.error(err);
    res.status(500).json({ error: 'Internal server error' });
  });
  return app;
}
