import { Router } from 'express';
import { query } from '../db.js';

const r = Router();
const PAGE_SIZE = 12;

// Public directory: paginated, searchable by username, name or headline.
r.get('/profiles', async (req, res) => {
  // Postgres rejects NUL bytes in text, so drop control characters before searching.
  const q = String(req.query.q ?? '').replace(/[\u0000-\u001f]/g, '').trim().slice(0, 60);
  const page = Math.max(1, Math.min(1000, Number(req.query.page) || 1));
  const like = `%${q.replace(/[\\%_]/g, (c) => '\\' + c)}%`;
  const where = `p.is_public AND ($1='' OR p.username ILIKE $2 OR u.name ILIKE $2 OR COALESCE(p.headline,'') ILIKE $2)`;
  const [list, total] = await Promise.all([
    query(
      `SELECT p.username, p.headline, u.name,
              (p.avatar_preset IS NOT NULL OR EXISTS(SELECT 1 FROM profile_image i WHERE i.profile_id=p.id AND i.kind='avatar')) AS has_avatar,
              COALESCE((SELECT 'u' || floor(extract(epoch FROM i.updated_at) * 1000)::bigint FROM profile_image i WHERE i.profile_id=p.id AND i.kind='avatar'),
                       'p-' || p.avatar_preset) AS avatar_version,
              (SELECT (data->>'totalStars')::int FROM platform_stat s WHERE s.profile_id=p.id AND s.platform='github') AS stars,
              (SELECT (data->>'solved')::int FROM platform_stat s WHERE s.profile_id=p.id AND s.platform='leetcode') AS solved
       FROM profile p JOIN app_user u ON u.id=p.user_id
       WHERE ${where} ORDER BY p.updated_at DESC LIMIT $3 OFFSET $4`,
      [q, like, PAGE_SIZE, (page - 1) * PAGE_SIZE]),
    query(`SELECT count(*)::int AS n FROM profile p JOIN app_user u ON u.id=p.user_id WHERE ${where}`, [q, like]),
  ]);
  res.json({ profiles: list.rows, total: total.rows[0].n, page, pageSize: PAGE_SIZE });
});

export default r;
