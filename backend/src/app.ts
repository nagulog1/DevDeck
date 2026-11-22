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
import authRoutes from './routes/auth.js';
import profileRoutes from './routes/profile.js';
import syncRoutes from './routes/sync.js';
import projectRoutes from './routes/projects.js';
import checkRoutes from './routes/check.js';
import communityRoutes from './routes/community.js';

export function createApp() {
  const app = express();
  const PgStore = connectPgSimple(session);
  setupAuth();

  app.set('trust proxy', 1);
  app.use(helmet());
  app.use(cors({ origin: config.clientUrl, credentials: true }));
  app.use(express.json({ limit: '100kb' }));
  app.use('/api', rateLimit({ windowMs: 60_000, limit: 120, standardHeaders: true, legacyHeaders: false }));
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
  app.use('/api', checkRoutes);
  app.use('/api', communityRoutes);

  app.use((err: any, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    console.error(err);
    res.status(500).json({ error: 'Internal server error' });
  });
  return app;
}
