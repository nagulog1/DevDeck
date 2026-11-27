import { Router } from 'express';
import passport from 'passport';
import { config } from '../config.js';
import { appRedirectUrl, isAppRedirect, sessionToken } from '../middleware/mobileAuth.js';

const r = Router();

// Without Google keys there is no strategy; say so instead of a 500.
// ?app=<redirect> is set by the mobile app; it is carried through Google as the OAuth state.
r.get('/google', (req, res, next) => {
  const app = req.query.app;
  if (app !== undefined && !isAppRedirect(app)) return res.status(400).json({ error: 'Unknown app redirect' });
  if (!config.google.clientId) {
    return res.redirect(isAppRedirect(app) ? `${app}${app.includes('?') ? '&' : '?'}error=unavailable` : `${config.clientUrl}/login?error=unavailable`);
  }
  passport.authenticate('google', { scope: ['profile', 'email'], ...(app ? { state: app } : {}) })(req, res, next);
});
// Any failure (cancelled, state mismatch, Google error) goes back to the login page, or to the app, with a message.
r.get('/google/callback', (req, res, next) => {
  const state = req.query.state;
  const toApp = isAppRedirect(state);
  passport.authenticate('google', (err: unknown, user: Express.User | false) => {
    if (err) console.error('google login failed:', (err as Error)?.message ?? err);
    if (err || !user) return res.redirect(toApp ? `${state}${state.includes('?') ? '&' : '?'}error=1` : `${config.clientUrl}/login?error=1`);
    req.logIn(user, (e) => {
      if (e) return next(e);
      if (!toApp) return res.redirect(`${config.clientUrl}/dashboard`);
      // Save first so the app's very first request finds the session.
      req.session.save((se) => (se ? next(se) : res.redirect(appRedirectUrl(state, sessionToken(req.sessionID, config.sessionSecret)))));
    });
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
