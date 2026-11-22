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
      return { platform, ok: true };
    } catch (e: any) {
      return { platform, ok: false, error: e.message };
    }
  }));
}
