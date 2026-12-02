import { Router } from 'express';
import passport from 'passport';
import rateLimit from 'express-rate-limit';
import { config } from '../config.js';
import { query } from '../db.js';
import {
  CODE_TTL_MS, PENDING_TTL_MS, hashCode, isAllowedRedirect, isAppState, isPkceValue, newCode,
  sessionToken, verifierMatches, withParams,
} from '../middleware/mobileAuth.js';

declare module 'express-session' {
  interface SessionData {
    // A mobile sign-in in progress in this browser (see middleware/mobileAuth.ts).
    mobileSignIn?: { redirectUri: string; state: string; codeChallenge: string; startedAt: number };
  }
}

const r = Router();

// Website sign-in. Without Google keys there is no strategy; say so instead of a 500.
r.get('/google', (req, res, next) => {
  // Apps from before the PKCE sign-in sent ?app=<redirect>. That flow handed out session tokens and is gone.
  if (req.query.app !== undefined) return res.status(410).type('text/plain').send('Please update the DevDeck app to sign in.');
  if (!config.google.clientId) return res.redirect(`${config.clientUrl}/login?error=unavailable`);
  // A mobile sign-in abandoned in this browser must not capture this website sign-in.
  if (req.session.mobileSignIn) delete req.session.mobileSignIn;
  passport.authenticate('google', { scope: ['profile', 'email'] })(req, res, next);
});

// Mobile app sign-in: the app opens this in the system browser.
r.get('/google/mobile', (req, res, next) => {
  const { redirect_uri: redirectUri, state, code_challenge: codeChallenge, code_challenge_method: method } = req.query;
  if (!isAllowedRedirect(redirectUri, { isProd: config.isProd })) {
    return res.status(400).type('text/plain').send(`This app address is not allowed to sign in: ${String(redirectUri ?? '').slice(0, 300)}`);
  }
  // From here on the redirect is trusted, so errors can go back to the app.
  if (!isAppState(state) || !isPkceValue(codeChallenge) || method !== 'S256') {
    return res.redirect(withParams(redirectUri, { error: 'invalid_request', ...(isAppState(state) ? { state } : {}) }));
  }
  if (!config.google.clientId) return res.redirect(withParams(redirectUri, { error: 'unavailable', state }));
  req.session.mobileSignIn = { redirectUri, state, codeChallenge, startedAt: Date.now() };
  // passport keeps its own random OAuth `state` in the session and checks it on the way back.
  // select_account: Google always asks which account, so a link someone else sends can't sign in silently.
  passport.authenticate('google', { scope: ['profile', 'email'], prompt: 'select_account' } as passport.AuthenticateOptions)(req, res, next);
});

// Google sends both website and mobile sign-ins here. Any failure (cancelled, state mismatch, Google error)
// goes back to the login page, or to the app, with a message.
r.get('/google/callback', (req, res, next) => {
  const pending = req.session.mobileSignIn;
  const mobile = pending && Date.now() - pending.startedAt < PENDING_TTL_MS && isAllowedRedirect(pending.redirectUri, { isProd: config.isProd })
    ? pending : null;
  if (pending) delete req.session.mobileSignIn;

  passport.authenticate('google', (err: unknown, user: { id: number } | false) => {
    if (err) console.error('google login failed:', (err as Error)?.message ?? err);
    if (mobile) {
      if (err || !user) return res.redirect(withParams(mobile.redirectUri, { error: 'access_denied', state: mobile.state }));
      // The browser itself is not signed in: the app gets its own session when it trades the code.
      const code = newCode();
      query(
        `INSERT INTO mobile_auth_code (code_hash, user_id, code_challenge, redirect_uri, expires_at)
         VALUES ($1, $2, $3, $4, now() + $5 * interval '1 millisecond')`,
        [hashCode(code), user.id, mobile.codeChallenge, mobile.redirectUri, CODE_TTL_MS],
      ).then(
        () => req.session.save(() => res.redirect(withParams(mobile.redirectUri, { code, state: mobile.state }))),
        next,
      );
      return;
    }
    if (err || !user) return res.redirect(`${config.clientUrl}/login?error=1`);
    req.logIn(user, (e) => (e ? next(e) : res.redirect(`${config.clientUrl}/dashboard`)));
  })(req, res, next);
});

const tokenLimiter = rateLimit({ windowMs: 10 * 60_000, limit: 20, standardHeaders: true, legacyHeaders: false });

// The app trades a one-time code for a session token, proving with the PKCE verifier that it started the sign-in.
r.post('/mobile/token', tokenLimiter, async (req, res, next) => {
  try {
    const { code, code_verifier: verifier, redirect_uri: redirectUri } = req.body ?? {};
    if (typeof code !== 'string' || code.length > 100 || !isPkceValue(verifier) || typeof redirectUri !== 'string') {
      return res.status(400).json({ error: 'invalid_request' });
    }
    await query('DELETE FROM mobile_auth_code WHERE expires_at < now()');
    // DELETE ... RETURNING: the code works once, even if two requests race.
    const { rows } = await query(
      'DELETE FROM mobile_auth_code WHERE code_hash=$1 AND expires_at >= now() RETURNING user_id, code_challenge, redirect_uri',
      [hashCode(code)],
    );
    const row = rows[0];
    if (!row || row.redirect_uri !== redirectUri || !verifierMatches(verifier, row.code_challenge)) {
      return res.status(400).json({ error: 'invalid_grant' });
    }
    // A fresh session just for this app install (login regenerates the session id).
    req.logIn({ id: row.user_id } as Express.User, (e) => {
      if (e) return next(e);
      req.session.save((se) => {
        if (se) return next(se);
        res.set('Cache-Control', 'no-store').json({ token: sessionToken(req.sessionID, config.sessionSecret) });
      });
    });
  } catch (e) { next(e); }
});

r.get('/me', (req, res) => res.json({ user: req.user ?? null }));
r.post('/logout', (req, res, next) => {
  req.logout((err) => {
    if (err) return next(err);
    req.session.destroy(() => res.json({ ok: true }));
  });
});

export default r;
