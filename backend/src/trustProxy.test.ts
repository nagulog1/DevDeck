import test from 'node:test';
import assert from 'node:assert/strict';
import type { AddressInfo } from 'node:net';
import express from 'express';
import { trustProxySetting } from './trustProxy.js';

/** What req.ip comes out as for a request (from loopback, like Render's balancer on a private address). */
async function ipFor(xff: string | undefined, env: NodeJS.ProcessEnv = {}) {
  const app = express();
  app.set('trust proxy', trustProxySetting(env));
  app.get('/', (req, res) => res.send(req.ip));
  const server = app.listen(0);
  try {
    const { port } = server.address() as AddressInfo;
    const res = await fetch(`http://127.0.0.1:${port}/`, { headers: xff ? { 'x-forwarded-for': xff } : {} });
    return await res.text();
  } finally {
    server.close();
  }
}

test('the visitor is the address that reached the first proxy', async () => {
  assert.equal(await ipFor('203.0.113.7'), '203.0.113.7');
});

test('skips Cloudflare and private hops however many there are', async () => {
  assert.equal(await ipFor('203.0.113.7, 162.158.90.1'), '203.0.113.7');
  assert.equal(await ipFor('203.0.113.7, 172.70.1.2, 10.204.3.4'), '203.0.113.7');
  assert.equal(await ipFor('2001:db8::1, 2a06:98c1::5'), '2001:db8::1');
});

test('a visitor cannot choose their address by sending X-Forwarded-For', async () => {
  // The visitor sent "1.1.1.1, 8.8.8.8"; Cloudflare and the balancer appended the real address and their own.
  assert.equal(await ipFor('1.1.1.1, 8.8.8.8, 203.0.113.7, 162.158.90.1'), '203.0.113.7');
});

test('TRUST_PROXY overrides with a hop count or a list', () => {
  assert.equal(trustProxySetting({ TRUST_PROXY: '2' }), 2);
  assert.deepEqual(trustProxySetting({ TRUST_PROXY: 'loopback, 10.0.0.0/8' }), ['loopback', '10.0.0.0/8']);
  assert.ok((trustProxySetting({}) as string[]).includes('uniquelocal'));
});
