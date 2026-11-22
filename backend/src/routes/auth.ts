import { Router } from 'express';
import passport from 'passport';
import { config } from '../config.js';

const r = Router();

r.get('/google', passport.authenticate('google', { scope: ['profile', 'email'] }));
r.get('/google/callback',
  passport.authenticate('google', { failureRedirect: `${config.clientUrl}/login?error=1` }),
  (_req, res) => res.redirect(`${config.clientUrl}/dashboard`));
r.get('/me', (req, res) => res.json({ user: req.user ?? null }));
r.post('/logout', (req, res, next) => {
  req.logout((err) => {
    if (err) return next(err);
    req.session.destroy(() => res.json({ ok: true }));
  });
});

export default r;
