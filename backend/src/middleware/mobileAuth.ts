import crypto from 'node:crypto';
import type { RequestHandler } from 'express';
import signature from 'cookie-signature';

// Sign-in for the mobile app (OAuth 2.0 for native apps, RFC 8252, with PKCE, RFC 7636).
//
// 1. The app makes a random `state` and a PKCE verifier, and opens
//    /api/auth/google/mobile?redirect_uri=..&state=..&code_challenge=..&code_challenge_method=S256
//    in the system browser. The redirect must be on a fixed allowlist. The request is kept in the
//    browser's session, and passport keeps its own OAuth nonce, so the Google round trip is checked.
// 2. After Google, the browser is sent to <redirect_uri>?code=<one-time code>&state=<app state>.
//    The code lives 2 minutes, works once, and is useless without the verifier, which never left the app.
// 3. The app checks `state` matches the sign-in it started, then POSTs code + verifier to
//    /api/auth/mobile/token and gets a session token in the JSON response.
// 4. The app sends `Authorization: Bearer <token>` on every request, which is turned into the usual
//    session cookie before express-session runs, so every existing route works unchanged.

export const SESSION_COOKIE = 'connect.sid';
export const CODE_TTL_MS = 2 * 60 * 1000;
export const PENDING_TTL_MS = 10 * 60 * 1000;

// The installed app (iOS, Android). Always allowed.
export const APP_REDIRECT = 'devdeck://auth';

/**
 * Redirects allowed to receive a sign-in code: the installed app, plus exact addresses listed in
 * MOBILE_REDIRECT_URIS (comma-separated, e.g. an Expo Go address for a published update).
 * Outside production, Expo Go on a LAN address and the Expo web preview on localhost are also allowed,
 * so development works without setup. There is no pattern matching in production.
 */
export function isAllowedRedirect(value: unknown, opts: { isProd: boolean; extra?: string } = { isProd: true }): value is string {
  if (typeof value !== 'string' || value.length > 300) return false;
  if (value === APP_REDIRECT) return true;
  const extra = (opts.extra ?? process.env.MOBILE_REDIRECT_URIS ?? '').split(',').map((s) => s.trim()).filter(Boolean);
  if (extra.includes(value)) return true;
  if (opts.isProd) return false;
  return /^exp:\/\/[a-z0-9.-]+(:\d+)?\/--\/auth$/i.test(value)
    || /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?\/auth$/.test(value);
}

// base64url without padding, 43-128 characters (RFC 7636 section 4).
const PKCE_VALUE = /^[A-Za-z0-9\-._~]{43,128}$/;
export const isPkceValue = (v: unknown): v is string => typeof v === 'string' && PKCE_VALUE.test(v);
export const isAppState = (v: unknown): v is string => typeof v === 'string' && /^[A-Za-z0-9\-._~]{16,128}$/.test(v);

export const pkceChallenge = (verifier: string) => crypto.createHash('sha256').update(verifier).digest('base64url');

export function verifierMatches(verifier: string, challenge: string): boolean {
  const a = Buffer.from(pkceChallenge(verifier));
  const b = Buffer.from(challenge);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

export const newCode = () => crypto.randomBytes(32).toString('base64url');
export const hashCode = (code: string) => crypto.createHash('sha256').update(code).digest('hex');

export function withParams(redirect: string, params: Record<string, string>): string {
  const qs = new URLSearchParams(params).toString();
  return `${redirect}${redirect.includes('?') ? '&' : '?'}${qs}`;
}

export function sessionToken(sessionId: string, secret: string): string {
  return 's:' + signature.sign(sessionId, secret);
}

// Turns a bearer token into the session cookie. The bearer token wins over any cookie the native
// HTTP stack may have kept, so signing out and in again in the app never uses a stale session.
export const bearerToSessionCookie: RequestHandler = (req, _res, next) => {
  const h = req.headers.authorization;
  if (h && h.startsWith('Bearer ')) {
    const token = h.slice(7).trim();
    if (token.startsWith('s:') && token.length < 500) {
      req.headers.cookie = `${SESSION_COOKIE}=${encodeURIComponent(token)}`;
    }
  }
  next();
};
