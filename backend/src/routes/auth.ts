import { Router } from 'express';
import passport from 'passport';
import { config } from '../config.js';
import { appRedirectUrl, isAppRedirect, sessionToken } from '../middleware/mobileAuth.js';

const r = Router();

// ?app=<redirect> is set by the mobile app; it is carried through Google as the OAuth state.
r.get('/google', (req, res, next) => {
  const app = req.query.app;
  if (app !== undefined && !isAppRedirect(app)) return res.status(400).json({ error: 'Unknown app redirect' });
  passport.authenticate('google', { scope: ['profile', 'email'], ...(app ? { state: app } : {}) })(req, res, next);
});
r.get('/google/callback',
  (req, res, next) => {
    const state = req.query.state;
    const failTo = isAppRedirect(state) ? `${state}${state.includes('?') ? '&' : '?'}error=1` : `${config.clientUrl}/login?error=1`;
    passport.authenticate('google', { failureRedirect: failTo })(req, res, next);
  },
  (req, res) => {
    const state = req.query.state;
    if (isAppRedirect(state)) {
      // Save first so the app's very first request finds the session.
      return req.session.save(() => res.redirect(appRedirectUrl(state, sessionToken(req.sessionID, config.sessionSecret))));
    }
    res.redirect(`${config.clientUrl}/dashboard`);
  });
r.get('/me', (req, res) => res.json({ user: req.user ?? null }));
r.post('/logout', (req, res, next) => {
  req.logout((err) => {
    if (err) return next(err);
    req.session.destroy(() => res.json({ ok: true }));
  });
});

export default r;
