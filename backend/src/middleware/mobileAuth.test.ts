import { test } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import signature from 'cookie-signature';
import {
  bearerToSessionCookie, isAllowedRedirect, isAppState, isPkceValue, pkceChallenge, sessionToken, verifierMatches, withParams,
} from './mobileAuth.js';

test('production allows only the app and exact extra redirects', () => {
  const prod = { isProd: true, extra: 'exp://u.expo.dev/abc?channel-name=preview/--/auth' };
  assert.equal(isAllowedRedirect('devdeck://auth', prod), true);
  assert.equal(isAllowedRedirect('exp://u.expo.dev/abc?channel-name=preview/--/auth', prod), true);
  assert.equal(isAllowedRedirect('exp://attacker.example.com/--/auth', prod), false);
  assert.equal(isAllowedRedirect('exp://192.168.1.4:8081/--/auth', prod), false);
  assert.equal(isAllowedRedirect('devdeck://auth/../x', prod), false);
  assert.equal(isAllowedRedirect('devdeck://evil', prod), false);
  assert.equal(isAllowedRedirect('http://localhost:8081/auth', prod), false);
  assert.equal(isAllowedRedirect('https://evil.com/auth', prod), false);
  assert.equal(isAllowedRedirect(['devdeck://auth'], prod), false);
  assert.equal(isAllowedRedirect(undefined, prod), false);
});

test('development also allows Expo Go and the web preview', () => {
  const dev = { isProd: false, extra: '' };
  assert.equal(isAllowedRedirect('exp://192.168.1.4:8081/--/auth', dev), true);
  assert.equal(isAllowedRedirect('http://localhost:8081/auth', dev), true);
  assert.equal(isAllowedRedirect('exp://192.168.1.4:8081/--/other', dev), false);
  assert.equal(isAllowedRedirect('http://evil.com/auth', dev), false);
});

test('PKCE S256 check', () => {
  const verifier = crypto.randomBytes(32).toString('base64url');
  const challenge = pkceChallenge(verifier);
  assert.equal(isPkceValue(verifier), true);
  assert.equal(isPkceValue(challenge), true);
  assert.equal(verifierMatches(verifier, challenge), true);
  assert.equal(verifierMatches(crypto.randomBytes(32).toString('base64url'), challenge), false);
  assert.equal(verifierMatches(verifier, 'short'), false);
  // RFC 7636 appendix B example
  assert.equal(pkceChallenge('dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk'), 'E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM');
  assert.equal(isPkceValue('too-short'), false);
  assert.equal(isAppState('abc'), false);
  assert.equal(isAppState('a'.repeat(32)), true);
});

test('withParams appends query parameters', () => {
  assert.equal(withParams('devdeck://auth', { code: 'a b', state: 's' }), 'devdeck://auth?code=a+b&state=s');
  assert.equal(withParams('exp://h/--/auth?x=1', { error: 'e' }), 'exp://h/--/auth?x=1&error=e');
});

test('sessionToken is the signed cookie value express-session expects', () => {
  const t = sessionToken('abc', 'secret');
  assert.ok(t.startsWith('s:'));
  assert.equal(signature.unsign(t.slice(2), 'secret'), 'abc');
});

test('bearerToSessionCookie: the bearer token wins over a stored cookie', () => {
  const run = (headers: Record<string, string>) => {
    const req: any = { headers: { ...headers } };
    bearerToSessionCookie(req, {} as any, () => {});
    return req.headers.cookie;
  };
  assert.equal(run({ authorization: 'Bearer s:abc.def' }), 'connect.sid=s%3Aabc.def');
  assert.equal(run({ authorization: 'Bearer s:abc', cookie: 'connect.sid=x' }), 'connect.sid=s%3Aabc');
  assert.equal(run({ authorization: 'Bearer nope', cookie: 'connect.sid=x' }), 'connect.sid=x');
  assert.equal(run({}), undefined);
});
