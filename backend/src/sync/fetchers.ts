import { config } from '../config.js';

const TIMEOUT_MS = 8000;

async function getJson(url: string, init: RequestInit = {}): Promise<any> {
  const res = await fetch(url, { ...init, signal: AbortSignal.timeout(TIMEOUT_MS) });
  if (!res.ok) throw new Error(`${new URL(url).host} responded ${res.status}`);
  return res.json();
}

/** Turn LeetCode's {"unixSeconds": count} JSON string into {"YYYY-MM-DD": count}. */
export function leetcodeCalendar(raw: string | null | undefined): Record<string, number> {
  const out: Record<string, number> = {};
  if (!raw) return out;
  let parsed: Record<string, number>;
  try { parsed = JSON.parse(raw); } catch { return out; }
  for (const [ts, count] of Object.entries(parsed)) {
    const day = new Date(Number(ts) * 1000).toISOString().slice(0, 10);
    out[day] = (out[day] ?? 0) + Number(count);
  }
  return out;
}

async function githubCalendar(username: string, headers: Record<string, string>): Promise<Record<string, number>> {
  const out: Record<string, number> = {};
  if (config.githubToken) {
    // Full-year contribution calendar needs the GraphQL API, which requires a token.
    const q = `query($u:String!){ user(login:$u){ contributionsCollection{ contributionCalendar{ weeks{ contributionDays{ date contributionCount } } } } } }`;
    const json = await getJson('https://api.github.com/graphql', {
      method: 'POST', headers: { ...headers, 'Content-Type': 'application/json' },
      body: JSON.stringify({ query: q, variables: { u: username } }),
    });
    for (const w of json?.data?.user?.contributionsCollection?.contributionCalendar?.weeks ?? [])
      for (const d of w.contributionDays) if (d.contributionCount) out[d.date] = d.contributionCount;
    return out;
  }
  // Without a token, fall back to recent public events (GitHub keeps about 90 days).
  const events = await getJson(`https://api.github.com/users/${encodeURIComponent(username)}/events/public?per_page=100`, { headers });
  for (const e of events as any[]) {
    const day = String(e.created_at).slice(0, 10);
    out[day] = (out[day] ?? 0) + (e.type === 'PushEvent' ? (e.payload?.size ?? 1) : 1);
  }
  return out;
}

export async function fetchGithubRepos(username: string) {
  const headers: Record<string, string> = { Accept: 'application/vnd.github+json', 'User-Agent': 'devdeck' };
  if (config.githubToken) headers.Authorization = `Bearer ${config.githubToken}`;
  const repos = await getJson(`https://api.github.com/users/${encodeURIComponent(username)}/repos?per_page=100&sort=pushed`, { headers });
  return (repos as any[]).filter((r) => !r.fork)
    .sort((a, b) => b.stargazers_count - a.stargazers_count)
    .map((r) => ({ title: String(r.name).slice(0, 80), description: r.description ? String(r.description).slice(0, 240) : null, url: String(r.html_url) }));
}

export async function platformExists(platform: string, id: string): Promise<boolean> {
  try {
    if (platform === 'github') {
      const h: Record<string, string> = { 'User-Agent': 'devdeck' };
      if (config.githubToken) h.Authorization = `Bearer ${config.githubToken}`;
      const res = await fetch(`https://api.github.com/users/${encodeURIComponent(id)}`, { headers: h, signal: AbortSignal.timeout(TIMEOUT_MS) });
      return res.ok;
    }
    if (platform === 'leetcode') { await fetchLeetcode(id); return true; }
    if (platform === 'codeforces') { await fetchCodeforces(id); return true; }
  } catch { /* treated as not found */ }
  return false;
}

export async function fetchGithub(username: string) {
  const headers: Record<string, string> = { Accept: 'application/vnd.github+json', 'User-Agent': 'devdeck' };
  if (config.githubToken) headers.Authorization = `Bearer ${config.githubToken}`;
  const u = encodeURIComponent(username);
  const [user, repos] = await Promise.all([
    getJson(`https://api.github.com/users/${u}`, { headers }),
    getJson(`https://api.github.com/users/${u}/repos?per_page=100&sort=pushed`, { headers }),
  ]);
  const langs: Record<string, number> = {};
  let stars = 0;
  for (const r of repos as any[]) {
    if (r.fork) continue;
    stars += r.stargazers_count ?? 0;
    if (r.language) langs[r.language] = (langs[r.language] ?? 0) + 1;
  }
  const topLanguages = Object.entries(langs).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([name, repos]) => ({ name, repos }));
  const topRepos = (repos as any[]).filter((r) => !r.fork).sort((a, b) => b.stargazers_count - a.stargazers_count).slice(0, 3)
    .map((r) => ({ name: r.name, stars: r.stargazers_count, url: r.html_url, language: r.language }));
  const calendar = await githubCalendar(username, headers).catch(() => ({}));
  return { followers: user.followers, publicRepos: user.public_repos, totalStars: stars, topLanguages, topRepos, url: user.html_url, calendar };
}

export async function fetchLeetcode(username: string) {
  const query = `query($u:String!){ matchedUser(username:$u){ submitStats{ acSubmissionNum{ difficulty count } } profile{ ranking } userCalendar{ submissionCalendar } } }`;
  const json = await getJson('https://leetcode.com/graphql', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Referer: 'https://leetcode.com' },
    body: JSON.stringify({ query, variables: { u: username } }),
  });
  const m = json?.data?.matchedUser;
  if (!m) throw new Error('LeetCode user not found');
  const by: Record<string, number> = {};
  for (const x of m.submitStats.acSubmissionNum) by[x.difficulty] = x.count;
  return { solved: by.All ?? 0, easy: by.Easy ?? 0, medium: by.Medium ?? 0, hard: by.Hard ?? 0, ranking: m.profile?.ranking ?? null, calendar: leetcodeCalendar(m.userCalendar?.submissionCalendar) };
}

export async function fetchCodeforces(handle: string) {
  const json = await getJson(`https://codeforces.com/api/user.info?handles=${encodeURIComponent(handle)}`);
  if (json.status !== 'OK') throw new Error('Codeforces user not found');
  const u = json.result[0];
  return { rating: u.rating ?? null, maxRating: u.maxRating ?? null, rank: u.rank ?? null, maxRank: u.maxRank ?? null };
}
