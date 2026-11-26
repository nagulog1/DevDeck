import { config } from '../config.js';

const TIMEOUT_MS = 8000;

async function getJson(url: string, init: RequestInit = {}): Promise<any> {
  const res = await fetch(url, { ...init, signal: AbortSignal.timeout(TIMEOUT_MS) });
  if (!res.ok) throw new Error(`${new URL(url).host} responded ${res.status}`);
  return res.json();
}

export async function fetchGithub(username: string) {
  const headers: Record<string, string> = { Accept: 'application/vnd.github+json', 'User-Agent': 'devdeck' };
  if (config.githubToken) headers.Authorization = `Bearer ${config.githubToken}`;
  const u = encodeURIComponent(username);
  const user = await getJson(`https://api.github.com/users/${u}`, { headers });
  // GitHub returns at most 100 repos per page; read up to 10 pages so star totals aren't cut off.
  const repos: any[] = [];
  for (let page = 1; page <= 10; page++) {
    const batch = await getJson(`https://api.github.com/users/${u}/repos?per_page=100&sort=pushed&page=${page}`, { headers });
    repos.push(...batch);
    if (batch.length < 100) break;
  }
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
  const contributions = await fetchGithubContributions(username).catch(() => null);
  return { followers: user.followers, publicRepos: user.public_repos, totalStars: stars, topLanguages, topRepos, url: user.html_url, contributions };
}

/** Last-year contribution counts. The GraphQL API requires a token, so this is skipped without one. */
async function fetchGithubContributions(username: string) {
  if (!config.githubToken) return null;
  const query = 'query($u:String!){ user(login:$u){ contributionsCollection{ contributionCalendar{ totalContributions weeks{ contributionDays{ date contributionCount } } } } } }';
  const json = await getJson('https://api.github.com/graphql', {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + config.githubToken, 'Content-Type': 'application/json', 'User-Agent': 'devdeck' },
    body: JSON.stringify({ query, variables: { u: username } }),
  });
  const cal = json?.data?.user?.contributionsCollection?.contributionCalendar;
  if (!cal) return null;
  const days = (cal.weeks as any[]).flatMap((w) => w.contributionDays as any[]);
  return { total: cal.totalContributions as number, startDate: days[0]?.date as string, counts: days.map((d) => d.contributionCount as number) };
}

export async function fetchLeetcode(username: string) {
  const query = `query($u:String!){ matchedUser(username:$u){ submitStats{ acSubmissionNum{ difficulty count } } profile{ ranking } badges{ displayName } } userContestRanking(username:$u){ rating attendedContestsCount topPercentage } }`;
  const json = await getJson('https://leetcode.com/graphql', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Referer: 'https://leetcode.com' },
    body: JSON.stringify({ query, variables: { u: username } }),
  });
  const m = json?.data?.matchedUser;
  if (!m) throw new Error('LeetCode user not found');
  const by: Record<string, number> = {};
  for (const x of m.submitStats.acSubmissionNum) by[x.difficulty] = x.count;
  const c = json?.data?.userContestRanking;
  const badges: string[] = (m.badges ?? []).map((b: any) => b.displayName).filter(Boolean);
  return {
    solved: by.All ?? 0, easy: by.Easy ?? 0, medium: by.Medium ?? 0, hard: by.Hard ?? 0, ranking: m.profile?.ranking ?? null,
    contest: c ? { rating: Math.round(c.rating), attended: c.attendedContestsCount, topPercentage: c.topPercentage } : null,
    badges,
  };
}

export async function fetchCodeforces(handle: string) {
  const json = await getJson(`https://codeforces.com/api/user.info?handles=${encodeURIComponent(handle)}`);
  if (json.status !== 'OK') throw new Error('Codeforces user not found');
  const u = json.result[0];
  return { rating: u.rating ?? null, maxRating: u.maxRating ?? null, rank: u.rank ?? null, maxRank: u.maxRank ?? null };
}
