import { test } from 'node:test';
import assert from 'node:assert/strict';
import signature from 'cookie-signature';
import { appRedirectUrl, bearerToSessionCookie, isAppRedirect, sessionToken } from './mobileAuth.js';

test('isAppRedirect accepts only allowed app schemes', () => {
  const schemes = ['devdeck', 'exp'];
  assert.equal(isAppRedirect('devdeck://auth', schemes), true);
  assert.equal(isAppRedirect('exp://192.168.1.4:8081/--/auth', schemes), true);
  assert.equal(isAppRedirect('https://evil.com/auth', schemes), false);
  assert.equal(isAppRedirect('evil://auth', schemes), false);
  assert.equal(isAppRedirect('javascript:alert(1)', schemes), false);
  assert.equal(isAppRedirect(['devdeck://auth'], schemes), false);
  assert.equal(isAppRedirect(undefined, schemes), false);
});

test('sessionToken is the signed cookie value express-session expects', () => {
  const t = sessionToken('abc', 'secret');
  assert.ok(t.startsWith('s:'));
  assert.equal(signature.unsign(t.slice(2), 'secret'), 'abc');
});

test('appRedirectUrl appends the token', () => {
  assert.equal(appRedirectUrl('devdeck://auth', 's:a.b'), 'devdeck://auth?token=s%3Aa.b');
  assert.equal(appRedirectUrl('exp://h/--/auth?x=1', 't'), 'exp://h/--/auth?x=1&token=t');
});

test('bearerToSessionCookie sets the cookie header only when no cookie is present', () => {
  const run = (headers: Record<string, string>) => {
    const req: any = { headers: { ...headers } };
    bearerToSessionCookie(req, {} as any, () => {});
    return req.headers.cookie;
  };
  assert.equal(run({ authorization: 'Bearer s:abc.def' }), 'connect.sid=s%3Aabc.def');
  assert.equal(run({ authorization: 'Bearer s:abc', cookie: 'connect.sid=x' }), 'connect.sid=x');
  assert.equal(run({ authorization: 'Bearer nope' }), undefined);
  assert.equal(run({}), undefined);
});
