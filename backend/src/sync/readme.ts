import { config } from '../config.js';

const MAX_FEATURES = 4;
const MAX_LEN = 90;
const FEATURE_HEADING = /feature|highlight|what (it|this) (does|offers)|capabilit|key points|why /i;

function clean(s: string): string {
  return s
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '')          // images
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')        // links -> text
    .replace(/<[^>]+>/g, '')                        // html tags
    .replace(/[*_`~]/g, '')                         // emphasis / code marks
    .replace(/\p{Extended_Pictographic}️?/gu, '') // emoji
    .replace(/\s+/g, ' ')
    .trim();
}

/** Pulls the headline bullets from a README's "Features"-style section. Returns [] when there is none. */
export function extractFeatures(markdown: string): string[] {
  const lines = markdown.replace(/```[\s\S]*?```/g, '').split(/\r?\n/);
  const out: string[] = [];
  let inSection = false;
  for (const line of lines) {
    const heading = line.match(/^#{1,4}\s+(.*)$/);
    if (heading) {
      if (inSection) break;
      inSection = FEATURE_HEADING.test(heading[1]);
      continue;
    }
    if (!inSection) continue;
    const bullet = line.match(/^\s{0,3}(?:[-*+]|\d+[.)])\s+(.*)$/);
    if (!bullet) continue;
    let text = clean(bullet[1]);
    // "Title: long explanation" -> keep the short title when the line is long
    if (text.length > MAX_LEN && text.includes(':')) text = text.split(':')[0].trim();
    if (text.length > MAX_LEN) text = text.slice(0, MAX_LEN - 1).trimEnd() + '…';
    if (text.length >= 3) out.push(text);
    if (out.length === MAX_FEATURES) break;
  }
  return out;
}

export function parseGithubRepo(url: string): { owner: string; repo: string } | null {
  try {
    const u = new URL(url);
    if (u.hostname !== 'github.com' && u.hostname !== 'www.github.com') return null;
    const [owner, repo] = u.pathname.split('/').filter(Boolean);
    if (!owner || !repo) return null;
    return { owner, repo: repo.replace(/\.git$/, '') };
  } catch { return null; }
}

/** Best effort: any failure (private repo, no README, rate limit) yields no features rather than an error. */
export async function fetchReadmeFeatures(projectUrl: string | null | undefined): Promise<string[]> {
  const gh = projectUrl ? parseGithubRepo(projectUrl) : null;
  if (!gh) return [];
  const headers: Record<string, string> = { Accept: 'application/vnd.github.raw+json', 'User-Agent': 'devdeck' };
  if (config.githubToken) headers.Authorization = `Bearer ${config.githubToken}`;
  try {
    const res = await fetch(
      `https://api.github.com/repos/${encodeURIComponent(gh.owner)}/${encodeURIComponent(gh.repo)}/readme`,
      { headers, signal: AbortSignal.timeout(8000) });
    if (!res.ok) return [];
    return extractFeatures((await res.text()).slice(0, 200_000));
  } catch { return []; }
}
