import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type { Server } from 'node:http';
import express from 'express';
import { frontendRouter, HASHED_ASSETS, REVALIDATE } from './staticFiles.js';

let server: Server;
let base = '';

before(async () => {
  const dist = fs.mkdtempSync(path.join(os.tmpdir(), 'dist-'));
  fs.mkdirSync(path.join(dist, 'assets'));
  fs.writeFileSync(path.join(dist, 'index.html'), '<!doctype html><div id="root"></div>');
  fs.writeFileSync(path.join(dist, 'favicon.svg'), '<svg xmlns="http://www.w3.org/2000/svg"/>');
  fs.writeFileSync(path.join(dist, 'assets', 'index-abc123.js'), 'console.log(1)');
  const app = express();
  app.use(frontendRouter(dist));
  await new Promise<void>((done) => { server = app.listen(0, () => done()); });
  base = `http://127.0.0.1:${(server.address() as any).port}`;
});
after(() => server.close());

const get = (p: string) => fetch(base + p);

test('hashed build files are cached for a year', async () => {
  const res = await get('/assets/index-abc123.js');
  assert.equal(res.status, 200);
  assert.equal(res.headers.get('cache-control'), HASHED_ASSETS);
});

test('a missing hashed file is a 404, not index.html', async () => {
  const res = await get('/assets/index-old999.js');
  assert.equal(res.status, 404);
  assert.notEqual(res.headers.get('cache-control'), HASHED_ASSETS);
});

test('index.html is always re-checked, on app routes and by name', async () => {
  for (const p of ['/', '/u/someone', '/dashboard/account', '/index.html']) {
    const res = await get(p);
    assert.equal(res.status, 200, p);
    assert.match(res.headers.get('content-type') ?? '', /text\/html/, p);
    assert.equal(res.headers.get('cache-control'), REVALIDATE, p);
  }
});

test('files without a hash get a short cache', async () => {
  const res = await get('/favicon.svg');
  assert.equal(res.headers.get('cache-control'), 'public, max-age=3600');
});
