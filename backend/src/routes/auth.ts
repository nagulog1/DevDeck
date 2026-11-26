import { Router } from 'express';
import passport from 'passport';
import { config } from '../config.js';

const r = Router();

// Without Google keys there is no strategy; say so instead of a 500.
r.get('/google', (req, res, next) => {
  if (!config.google.clientId) return res.redirect(`${config.clientUrl}/login?error=unavailable`);
  passport.authenticate('google', { scope: ['profile', 'email'] })(req, res, next);
});
// Any failure (cancelled, state mismatch, Google error) goes back to the login page with a message.
r.get('/google/callback', (req, res, next) => {
  passport.authenticate('google', (err: unknown, user: Express.User | false) => {
    if (err) console.error('google login failed:', (err as Error)?.message ?? err);
    if (err || !user) return res.redirect(`${config.clientUrl}/login?error=1`);
    req.logIn(user, (e) => (e ? next(e) : res.redirect(`${config.clientUrl}/dashboard`)));
  })(req, res, next);
});
r.get('/me', (req, res) => res.json({ user: req.user ?? null }));
r.post('/logout', (req, res, next) => {
  req.logout((err) => {
    if (err) return next(err);
    req.session.destroy(() => res.json({ ok: true }));
  });
});

export default r;
