import type { RequestHandler } from 'express';
import signature from 'cookie-signature';

// Sign-in for the mobile app.
//
// The app opens /api/auth/google?app=<redirect> in the system browser. The redirect travels
// through Google as the OAuth `state`, and after login the callback sends the browser back to
// the app with a session token: <redirect>?token=<signed session id>. The app then sends
// `Authorization: Bearer <token>` on every request, which is turned into the usual session
// cookie before express-session runs, so every existing route works unchanged.

export const SESSION_COOKIE = 'connect.sid';

// Only the app's own schemes may receive a token. exp:// is Expo Go during development.
export function appRedirectSchemes(): string[] {
  return (process.env.MOBILE_REDIRECT_SCHEMES ?? 'devdeck,exp')
    .split(',').map((s) => s.trim().toLowerCase()).filter(Boolean);
}

export function isAppRedirect(value: unknown, schemes = appRedirectSchemes()): value is string {
  if (typeof value !== 'string' || value.length > 300) return false;
  const m = /^([a-z][a-z0-9+.-]*):\/\//i.exec(value);
  if (!m) return false;
  const scheme = m[1].toLowerCase();
  return scheme !== 'http' && scheme !== 'https' && schemes.includes(scheme);
}

export function sessionToken(sessionId: string, secret: string): string {
  return 's:' + signature.sign(sessionId, secret);
}

export function appRedirectUrl(redirect: string, token: string): string {
  return `${redirect}${redirect.includes('?') ? '&' : '?'}token=${encodeURIComponent(token)}`;
}

// Turns a bearer token into the session cookie. Requests that already carry a cookie are left alone.
export const bearerToSessionCookie: RequestHandler = (req, _res, next) => {
  const h = req.headers.authorization;
  if (h && h.startsWith('Bearer ') && !req.headers.cookie) {
    const token = h.slice(7).trim();
    if (token.startsWith('s:') && token.length < 500) {
      req.headers.cookie = `${SESSION_COOKIE}=${encodeURIComponent(token)}`;
    }
  }
  next();
};
