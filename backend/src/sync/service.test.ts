import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pool, query } from '../db.js';
import { migrate } from '../migrate.js';
import { syncProfile } from './service.js';

test('syncProfile stores successes and isolates failures', async () => {
  await migrate();
  const u = await query(`INSERT INTO app_user (google_id,email,name) VALUES ('t-sync','t-sync@x.dev','T') ON CONFLICT (google_id) DO UPDATE SET name='T' RETURNING id`);
  const p = await query(
    `INSERT INTO profile (user_id,username,github_username,leetcode_username,codeforces_handle)
     VALUES ($1,'sync-test','gh','lc','cf') ON CONFLICT (user_id) DO UPDATE SET github_username='gh' RETURNING id`, [u.rows[0].id]);
  const id = p.rows[0].id;
  const results = await syncProfile(id, {
    github: async () => ({ followers: 3 }),
    leetcode: async () => { throw new Error('boom'); },
    codeforces: async () => ({ rating: 1500 }),
  });
  assert.deepEqual(results.map((r) => [r.platform, r.ok]).sort(), [['codeforces', true], ['github', true], ['leetcode', false]]);
  const { rows } = await query('SELECT platform FROM platform_stat WHERE profile_id=$1 ORDER BY platform', [id]);
  assert.deepEqual(rows.map((r) => r.platform), ['codeforces', 'github']);
  await query('DELETE FROM app_user WHERE google_id=$1', ['t-sync']);
  await pool.end();
});
