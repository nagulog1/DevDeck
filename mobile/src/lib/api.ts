// Same API client as frontend/src/api.ts, talking to the same backend.
// Differences: absolute URLs, and the session travels as `Authorization: Bearer <token>` instead of a cookie.
import { API_URL } from './config';
import { getToken } from './token';

export interface User { id: number; email: string; name: string; avatarUrl: string | null }
export interface Profile {
  username: string; headline: string | null; bio: string | null;
  github_username: string | null; leetcode_username: string | null; codeforces_handle: string | null;
  is_public: boolean;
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
export interface ProjectInput { title: string; description: string; url: string; features: string }
// A file picked on the device (image picker / document picker).
export interface LocalFile { uri: string; name: string; mimeType: string; size?: number }

const clean = (p: ProjectInput) => ({
  title: p.title, description: p.description || null, url: p.url || null,
  features: p.features.split('\n').map((l) => l.trim()).filter(Boolean).slice(0, 4),
});

export class ApiError extends Error { constructor(message: string, public status: number) { super(message); } }

async function req<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = await getToken();
  let res: Response;
  try {
    res = await fetch(`${API_URL}/api${path}`, {
      ...init,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(init.headers as Record<string, string> | undefined),
      },
    });
  } catch {
    throw new ApiError(`Can't reach the DevDeck server at ${API_URL}`, 0);
  }
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    const msg = typeof body.error === 'string' ? body.error : 'Request failed';
    throw new ApiError(msg, res.status);
  }
  return res.json();
}

// Reads a picked file into a Blob so it can be sent as the raw request body, like the web's File upload.
async function blobOf(file: LocalFile): Promise<Blob> {
  return (await fetch(file.uri)).blob();
}

export const api = {
  me: () => req<{ user: User | null }>('/auth/me'),
  // Sign-in: trades the one-time code from the redirect, plus the PKCE verifier, for a session token.
  exchangeCode: (code: string, codeVerifier: string, redirectUri: string) =>
    req<{ token: string }>('/auth/mobile/token', {
      method: 'POST', body: JSON.stringify({ code, code_verifier: codeVerifier, redirect_uri: redirectUri }),
    }),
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
  uploadImage: async (kind: 'avatar' | 'banner', file: LocalFile) =>
    req<{ ok: true }>(`/profile/image/${kind}`, { method: 'PUT', headers: { 'Content-Type': file.mimeType }, body: await blobOf(file) }),
  deleteImage: (kind: 'avatar' | 'banner') => req<{ ok: true }>(`/profile/image/${kind}`, { method: 'DELETE' }),
  // Reads the stored resume PDF and fills the whole portfolio from it.
  extractResume: () => req<{ summary: ExtractionSummary }>('/resume/extract', { method: 'POST' }),
  getPortfolio: () => req<Portfolio>('/portfolio'),
  updateAccount: (name: string) => req<{ user: User }>('/account', { method: 'PUT', body: JSON.stringify({ name }) }),
  getResume: () => req<{ resume: ResumeInfo | null }>('/resume'),
  uploadResume: async (file: LocalFile) =>
    req<{ resume: ResumeInfo }>(`/resume?filename=${encodeURIComponent(file.name)}`, {
      method: 'PUT', headers: { 'Content-Type': 'application/pdf' }, body: await blobOf(file),
    }),
  deleteResume: () => req<{ ok: true }>('/resume', { method: 'DELETE' }),
  card: (username: string) => req<CardData>(`/u/${encodeURIComponent(username)}`),
};
