import { query } from '../db.js';
import { fetchCodeforces, fetchGithub, fetchLeetcode } from './fetchers.js';

export type Platform = 'github' | 'leetcode' | 'codeforces';
export type Fetchers = Record<Platform, (id: string) => Promise<unknown>>;

const defaultFetchers: Fetchers = { github: fetchGithub, leetcode: fetchLeetcode, codeforces: fetchCodeforces };

export interface SyncResult { platform: Platform; ok: boolean; error?: string }

/** Syncs every platform the profile has an id for. One platform failing never blocks the others. */
export async function syncProfile(profileId: number, fetchers: Fetchers = defaultFetchers): Promise<SyncResult[]> {
  const { rows } = await query(
    'SELECT github_username, leetcode_username, codeforces_handle FROM profile WHERE id=$1', [profileId]);
  const p = rows[0];
  if (!p) throw new Error('Profile not found');
  const targets: [Platform, string | null][] = [
    ['github', p.github_username], ['leetcode', p.leetcode_username], ['codeforces', p.codeforces_handle],
  ];
  return Promise.all(targets.filter(([, id]) => id).map(async ([platform, id]): Promise<SyncResult> => {
    try {
      const data = await fetchers[platform](id!);
      await query(
        `INSERT INTO platform_stat (profile_id, platform, data) VALUES ($1,$2,$3)
         ON CONFLICT (profile_id, platform) DO UPDATE SET data=EXCLUDED.data, synced_at=now()`,
        [profileId, platform, JSON.stringify(data)]);
      const badges = (data as { badges?: unknown })?.badges;
      if (Array.isArray(badges)) await replaceBadges(profileId, platform, badges.map(String));
      return { platform, ok: true };
    } catch (e: any) {
      return { platform, ok: false, error: e.message };
    }
  }));
}

/** Badges synced from a platform replace that platform's previous badges; manual ones are untouched. */
async function replaceBadges(profileId: number, source: string, labels: string[]) {
  await query('DELETE FROM badge WHERE profile_id=$1 AND source=$2', [profileId, source]);
  for (const label of labels.slice(0, 20)) {
    await query('INSERT INTO badge (profile_id, label, source) VALUES ($1,$2,$3)', [profileId, label.slice(0, 80), source]);
  }
}

const STALE_HOURS = 6;

/**
 * Re-syncs profiles that have linked accounts and haven't been tried recently, oldest attempt first.
 * The attempt is recorded before syncing, so profiles that always fail (a deleted GitHub user, say)
 * wait their turn instead of filling every batch and starving the rest. Runs one profile at a time.
 */
export async function syncStaleProfiles(fetchers: Fetchers = defaultFetchers): Promise<number> {
  const { rows } = await query(
    `UPDATE profile SET sync_attempted_at = now()
     WHERE id IN (
       SELECT p.id FROM profile p
       WHERE (p.github_username IS NOT NULL OR p.leetcode_username IS NOT NULL OR p.codeforces_handle IS NOT NULL)
         AND COALESCE(p.sync_attempted_at, 'epoch') < now() - make_interval(hours => $1)
       ORDER BY p.sync_attempted_at NULLS FIRST, p.id LIMIT 50)
     RETURNING id`, [STALE_HOURS]);
  for (const { id } of rows) {
    try { await syncProfile(id, fetchers); } catch (e) { console.error('background sync failed for profile', id, e); }
    await new Promise((r) => setTimeout(r, 1500)); // be gentle with third-party APIs
  }
  return rows.length;
}

export function startBackgroundSync(everyMinutes = 60) {
  const run = () => syncStaleProfiles().then((n) => n && console.log(`background sync: ${n} profile(s)`)).catch((e) => console.error('background sync error', e));
  setTimeout(run, 30_000);
  return setInterval(run, everyMinutes * 60_000);
}
