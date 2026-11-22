import { Router } from 'express';
import { query } from '../db.js';

const r = Router();

// Public directory of cards. tab=new shows the 20 most recent, tab=all lists everyone alphabetically (max 100).
r.get('/community', async (req, res) => {
  const recent = req.query.tab !== 'all';
  const { rows } = await query(
    `SELECT p.username, u.name, u.avatar_url, u.created_at
     FROM profile p JOIN app_user u ON u.id = p.user_id
     WHERE p.is_public
     ORDER BY ${recent ? 'u.created_at DESC' : 'lower(u.name) ASC'}
     LIMIT ${recent ? 20 : 100}`);
  res.json({ members: rows });
});

export default r;
