import { Router } from 'express';
import { query } from '../db.js';
import { requireAuth } from '../middleware/requireAuth.js';

const r = Router();

// Profile views for the signed-in user: totals plus a 14-day series.
r.get('/profile/analytics', requireAuth, async (req, res) => {
  const { rows } = await query('SELECT id FROM profile WHERE user_id=$1', [(req.user as any).id]);
  const pid = rows[0]?.id;
  if (!pid) return res.json({ total: 0, last7: 0, last30: 0, daily: [] });
  const [totals, daily] = await Promise.all([
    query(
      `SELECT count(*)::int AS total,
              count(*) FILTER (WHERE viewed_at > now() - interval '7 days')::int AS last7,
              count(*) FILTER (WHERE viewed_at > now() - interval '30 days')::int AS last30
       FROM profile_view WHERE profile_id=$1`, [pid]),
    query(
      `SELECT to_char(d::date,'YYYY-MM-DD') AS day, COALESCE(c.n,0)::int AS views
       FROM generate_series(current_date - 13, current_date, interval '1 day') d
       LEFT JOIN (SELECT viewed_at::date AS day, count(*) AS n FROM profile_view WHERE profile_id=$1 GROUP BY 1) c ON c.day=d::date
       ORDER BY d`, [pid]),
  ]);
  res.json({ ...totals.rows[0], daily: daily.rows });
});

export default r;
