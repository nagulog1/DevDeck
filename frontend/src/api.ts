export interface User { id: number; email: string; name: string; avatarUrl: string | null }
export interface Profile {
  username: string; headline: string | null; bio: string | null;
  github_username: string | null; leetcode_username: string | null; codeforces_handle: string | null;
  is_public: boolean;
  resume_public?: boolean;
  avatar_preset?: string | null; banner_preset?: string | null; // stock picture picked instead of an upload
}
export interface PublicProfile extends Profile { name: string; avatar_url: string | null }
export interface Stat { platform: 'github' | 'leetcode' | 'codeforces'; data: any; synced_at: string }
export interface Project { id: number; title: string; description: string | null; url: string | null; features: string[] }
export interface Badge { id: number; label: string; source: string | null }
export interface CardData { profile: PublicProfile; stats: Stat[]; projects: Project[]; badges: Badge[]; hasResume?: boolean; hasAvatar?: boolean; hasBanner?: boolean; avatarVersion?: string | null; bannerVersion?: string | null; portfolio?: Portfolio }
export type ItemKind = 'education' | 'experience' | 'writing';
export interface PortfolioItem { id: number; kind: ItemKind; title: string; org: string | null; location: string | null; dates: string | null; details: string[]; url: string | null }
export interface Portfolio { status: string | null; status_at: string | null; skills: string[]; items: PortfolioItem[] }
export interface ExtractionSummary { skills: number; education: number; experience: number; projects: number; status: boolean }
export interface ExploreItem { username: string; headline: string | null; name: string; has_avatar: boolean; avatar_version?: string | null; stars: number | null; solved: number | null }
export interface ResumeInfo { filename: string; size_bytes: number; uploaded_at: string }
export interface ProfileInput {
  username: string; headline: string; bio: string;
  githubUsername: string; leetcodeUsername: string; codeforcesHandle: string;
}

export type ImageKind = 'avatar' | 'banner';
export interface Presets { avatar: string[]; banner: string[] }
/** A user's profile picture / banner. `v` (avatarVersion / bannerVersion) makes the URL change with the picture. */
export const imageSrc = (username: string, kind: ImageKind, v?: string | number | null) =>
  `/api/u/${encodeURIComponent(username)}/image/${kind}${v ? `?v=${encodeURIComponent(String(v))}` : ''}`;
/** URL of one of the stock profile pictures / banners. */
export const presetUrl = (kind: ImageKind, id: string) => `/api/presets/${kind}/${encodeURIComponent(id)}.webp`;

export interface ProjectInput { title: string; description: string; url: string; features: string }
const clean = (p: ProjectInput) => ({
  title: p.title, description: p.description || null, url: p.url || null,
  features: p.features.split('\n').map((l) => l.trim()).filter(Boolean).slice(0, 4),
});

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
  listProjects: () => req<{ projects: Project[] }>('/projects'),
  addProject: (p: ProjectInput) => req<{ project: Project }>('/projects', { method: 'POST', body: JSON.stringify(clean(p)) }),
  updateProject: (id: number, p: ProjectInput) =>
    req<{ project: Project }>(`/projects/${id}`, { method: 'PUT', body: JSON.stringify(clean(p)) }),
  deleteProject: (id: number) => req<{ ok: true }>(`/projects/${id}`, { method: 'DELETE' }),
  explore: (q: string, page: number) =>
    req<{ profiles: ExploreItem[]; total: number; page: number; pageSize: number }>(`/profiles?q=${encodeURIComponent(q)}&page=${page}`),
  uploadImage: (kind: 'avatar' | 'banner', file: File) =>
    req<{ ok: true }>(`/profile/image/${kind}`, { method: 'PUT', headers: { 'Content-Type': file.type }, body: file }),
  deleteImage: (kind: 'avatar' | 'banner') => req<{ ok: true }>(`/profile/image/${kind}`, { method: 'DELETE' }),
  presets: () => req<Presets>('/presets'),
  // Picks a stock image (replacing an upload of the same kind); null clears it.
  setPreset: (kind: ImageKind, id: string | null) =>
    req<{ ok: true; id: string | null }>(`/profile/preset/${kind}`, { method: 'PUT', body: JSON.stringify({ id }) }),
  // Reads the stored resume PDF and fills the whole portfolio from it.
  extractResume: () => req<{ summary: ExtractionSummary }>('/resume/extract', { method: 'POST' }),
  getPortfolio: () => req<Portfolio>('/portfolio'),
  updateAccount: (name: string) => req<{ user: User }>('/account', { method: 'PUT', body: JSON.stringify({ name }) }),
  getResume: () => req<{ resume: ResumeInfo | null }>('/resume'),
  uploadResume: (file: File) =>
    req<{ resume: ResumeInfo }>(`/resume?filename=${encodeURIComponent(file.name)}`, {
      method: 'PUT', headers: { 'Content-Type': 'application/pdf' }, body: file,
    }),
  deleteResume: () => req<{ ok: true }>('/resume', { method: 'DELETE' }),
  setVisibility: (v: { isPublic?: boolean; resumePublic?: boolean }) =>
    req<{ is_public: boolean; resume_public: boolean }>('/profile/visibility', { method: 'PUT', body: JSON.stringify(v) }),
  // Permanently deletes the account; `confirm` must be the username.
  deleteAccount: (confirm: string) => req<{ ok: true }>('/account', { method: 'DELETE', body: JSON.stringify({ confirm }) }),
  card: (username: string) => req<CardData>(`/u/${encodeURIComponent(username)}`),
};
