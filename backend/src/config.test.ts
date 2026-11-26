import { test } from 'node:test';
import assert from 'node:assert/strict';
import { productionConfigProblems, withHostDefaults } from './config.js';

const good = {
  DATABASE_URL: 'postgres://u:p@db.example.com/devdeck',
  SESSION_SECRET: 'x'.repeat(48),
  CLIENT_URL: 'https://devdeck.example.com',
  GOOGLE_CALLBACK_URL: 'https://devdeck.example.com/api/auth/google/callback',
};

test('a complete production environment passes', () => {
  assert.deepEqual(productionConfigProblems(good), []);
});

test('missing or development settings are refused', () => {
  const problems = productionConfigProblems({ ...good, SESSION_SECRET: undefined, CLIENT_URL: 'http://localhost:5173' });
  assert.ok(problems.some((p) => p.startsWith('SESSION_SECRET is not set')));
  assert.ok(problems.some((p) => p.startsWith('CLIENT_URL is still the development default')));
});

test('weak secrets and plain-http URLs are refused', () => {
  const problems = productionConfigProblems({ ...good, SESSION_SECRET: 'change-me', GOOGLE_CALLBACK_URL: 'http://devdeck.example.com/cb' });
  assert.ok(problems.some((p) => p.includes('at least 32 characters')));
  assert.ok(problems.some((p) => p.startsWith('GOOGLE_CALLBACK_URL must start with https://')));
});

test('the host address fills in missing URL settings but never overrides given ones', () => {
  const env = withHostDefaults({ ...good, CLIENT_URL: undefined, GOOGLE_CALLBACK_URL: undefined, RENDER_EXTERNAL_URL: 'https://app.onrender.com/' });
  assert.equal(env.CLIENT_URL, 'https://app.onrender.com');
  assert.equal(env.GOOGLE_CALLBACK_URL, 'https://app.onrender.com/api/auth/google/callback');
  assert.deepEqual(productionConfigProblems(env), []);
  assert.equal(withHostDefaults({ ...good, RENDER_EXTERNAL_URL: 'https://app.onrender.com' }).CLIENT_URL, good.CLIENT_URL);
});
