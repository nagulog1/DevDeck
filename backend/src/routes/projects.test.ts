import { test } from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import type { AddressInfo } from 'node:net';
import { pool, query } from '../db.js';
import { migrate } from '../migrate.js';
import projectRoutes from './projects.js';

const asUser = (id: number): express.RequestHandler => (req: any, _res, next) => {
  req.isAuthenticated = () => true; req.user = { id }; next();
};
const serve = async (userId: number) => {
  const app = express(); app.use(express.json()); app.use(asUser(userId)); app.use('/api', projectRoutes);
  const server = app.listen(0); await new Promise((r) => server.once('listening', r));
  return { server, base: `http://localhost:${(server.address() as AddressInfo).port}/api` };
};
const json = (method: string, body?: unknown): RequestInit => ({ method, headers: { 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });

test('projects and badges: create, validate, and keep users separate', async () => {
  await migrate();
  const mk = async (g: string, uname: string) => {
    const u = await query(`INSERT INTO app_user (google_id,email,name) VALUES ($1,$2,'T') ON CONFLICT (google_id) DO UPDATE SET name='T' RETURNING id`, [g, g + '@x.dev']);
    await query(`INSERT INTO profile (user_id,username) VALUES ($1,$2) ON CONFLICT (user_id) DO NOTHING`, [u.rows[0].id, uname]);
    return u.rows[0].id as number;
  };
  const a = await mk('t-proj-a', 'proj-a'), b = await mk('t-proj-b', 'proj-b');
  const A = await serve(a), B = await serve(b);
  try {
    const ok = await fetch(`${A.base}/projects`, json('POST', { title: 'Tideline', description: 'Orders', url: 'https://example.com' }));
    assert.equal(ok.status, 201);
    const { project } = await ok.json() as any;
    assert.equal((await fetch(`${A.base}/projects`, json('POST', { title: 'Bad', url: 'javascript:alert(1)' }))).status, 400);
    assert.equal((await fetch(`${A.base}/projects`, json('POST', { title: '' }))).status, 400);
    // another user cannot edit or delete it
    assert.equal((await fetch(`${B.base}/projects/${project.id}`, json('PUT', { title: 'Hijack' }))).status, 404);
    assert.equal((await fetch(`${B.base}/projects/${project.id}`, json('DELETE'))).status, 404);
    assert.equal((await fetch(`${A.base}/projects/${project.id}`, json('PUT', { title: 'Renamed' }))).status, 200);
    const badge = await (await fetch(`${A.base}/badges`, json('POST', { label: '100 Days' }))).json() as any;
    assert.equal((await fetch(`${B.base}/badges/${badge.badge.id}`, json('DELETE'))).status, 404);
    assert.equal((await fetch(`${A.base}/badges/${badge.badge.id}`, json('DELETE'))).status, 200);
    assert.equal((await fetch(`${A.base}/projects/${project.id}`, json('DELETE'))).status, 200);
  } finally {
    A.server.close(); B.server.close();
    await query('DELETE FROM app_user WHERE google_id IN ($1,$2)', ['t-proj-a', 't-proj-b']);
    await pool.end();
  }
});
