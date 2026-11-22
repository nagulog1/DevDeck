export interface User { id: number; email: string; name: string; avatarUrl: string | null }
export interface Profile {
  username: string; headline: string | null; bio: string | null;
  github_username: string | null; leetcode_username: string | null; codeforces_handle: string | null;
  is_public: boolean;
}
export interface PublicProfile extends Profile { name: string; avatar_url: string | null }
export interface Stat { platform: 'github' | 'leetcode' | 'codeforces'; data: any; synced_at: string }
export interface Project { id: number; title: string; description: string | null; url: string | null }
export interface Badge { id: number; label: string; source: string | null }
export interface CardData { profile: PublicProfile; stats: Stat[]; projects: Project[]; badges: Badge[] }
export interface Member { username: string; name: string; avatar_url: string | null; created_at: string }
export interface ProfileInput {
  username: string; headline: string; bio: string;
  githubUsername: string; leetcodeUsername: string; codeforcesHandle: string;
}

async function req<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`/api${path}`, {
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    ...init,
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    const msg = typeof body.error === 'string' ? body.error : 'Request failed';
    throw Object.assign(new Error(msg), { status: res.status });
  }
  return res.json();
}

export const api = {
  me: () => req<{ user: User | null }>('/auth/me'),
  logout: () => req<{ ok: true }>('/auth/logout', { method: 'POST' }),
  getProfile: () => req<{ profile: Profile | null }>('/profile'),
  saveProfile: (p: ProfileInput) =>
    req<{ profile: Profile }>('/profile', {
      method: 'PUT',
      body: JSON.stringify({
        username: p.username,
        headline: p.headline || null,
        bio: p.bio || null,
        githubUsername: p.githubUsername || null,
        leetcodeUsername: p.leetcodeUsername || null,
        codeforcesHandle: p.codeforcesHandle || null,
      }),
    }),
  sync: () => req<{ results: { platform: string; ok: boolean; error?: string }[] }>('/profile/sync', { method: 'POST' }),
  projects: () => req<{ projects: Project[] }>('/projects'),
  addProject: (p: { title: string; description: string; url: string }) =>
    req<{ project: Project }>('/projects', { method: 'POST', body: JSON.stringify(p) }),
  deleteProject: (id: number) => req<{ ok: true }>(`/projects/${id}`, { method: 'DELETE' }),
  badges: () => req<{ badges: Badge[] }>('/badges'),
  addBadge: (label: string) => req<{ badge: Badge }>('/badges', { method: 'POST', body: JSON.stringify({ label }) }),
  deleteBadge: (id: number) => req<{ ok: true }>(`/badges/${id}`, { method: 'DELETE' }),
  check: (platform: 'github' | 'leetcode' | 'codeforces', id: string) =>
    req<{ valid: boolean }>(`/check/${platform}/${encodeURIComponent(id)}`),
  importGithub: () => req<{ added: number }>('/projects/import-github', { method: 'POST' }),
  community: (tab: 'new' | 'all') => req<{ members: Member[] }>(`/community?tab=${tab}`),
  card: (username: string) => req<CardData>(`/u/${encodeURIComponent(username)}`),
};
