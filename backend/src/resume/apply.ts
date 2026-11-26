import { pool } from '../db.js';
import { fetchReadmeFeatures } from '../sync/readme.js';
import type { ParsedResume } from './parse.js';
import { ResumeParseError } from './errors.js';

const clip = (s: string | null | undefined, n: number): string | null => {
  const t = (s ?? '').replace(/\s+/g, ' ').trim();
  return t ? t.slice(0, n) : null;
};
const httpUrl = (u: string | null | undefined): string | null => {
  try {
    const x = new URL((u ?? '').trim());
    return (x.protocol === 'http:' || x.protocol === 'https:') && x.href.length <= 300 ? x.href : null;
  } catch { return null; }
};

export interface ExtractionSummary { skills: number; education: number; experience: number; projects: number; status: boolean }

/**
 * Saves what was read from the resume. Education, experience and skills are replaced; projects are merged by title so
 * ones added by hand (with README features) survive; headline and bio only fill empty fields.
 * Model output is clamped to the same limits the editors enforce rather than trusted.
 */
export async function applyExtraction(profileId: number, p: ParsedResume): Promise<ExtractionSummary> {
  const items = (kind: 'education' | 'experience') =>
    (kind === 'education'
      ? p.education.map((e) => ({ title: e.degree, org: e.school, location: e.location, dates: e.dates, details: e.details }))
      : p.experience.map((e) => ({ title: e.role, org: e.company, location: e.location, dates: e.dates, details: e.highlights })))
      .map((i) => ({
        title: clip(i.title, 150), org: clip(i.org, 150), location: clip(i.location, 100), dates: clip(i.dates, 40),
        details: i.details.map((d) => clip(d, 300)).filter((d): d is string => !!d).slice(0, 6),
      }))
      .filter((i): i is typeof i & { title: string } => !!i.title)
      .slice(0, 15);

  const education = items('education');
  const experience = items('experience');
  const skills = [...new Set(p.skills.map((s) => clip(s, 30)).filter((s): s is string => !!s))].slice(0, 30);
  const projects = p.projects
    .map((x) => ({ title: clip(x.title, 100), description: clip(x.description, 500), url: httpUrl(x.url) }))
    .filter((x): x is typeof x & { title: string } => !!x.title)
    .slice(0, 10);
  const status = clip(p.current_status, 140);

  // An empty or failed read must never wipe what the person already has.
  if (!education.length && !experience.length && !skills.length) {
    throw new ResumeParseError('No skills, education or experience could be read from this resume, so nothing was changed. '
      + 'Make sure it is a text-based PDF (not a scanned image) and try again.', 422);
  }

  // README feature bullets for projects linked to a GitHub repo (best effort, outside the transaction).
  const withFeatures = await Promise.all(projects.map(async (x) => ({ ...x, features: await fetchReadmeFeatures(x.url) })));

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    // A section only gets replaced when the new read found something for it, so one section the
    // model happens to miss doesn't delete what is already there.
    for (const [kind, list] of [['education', education], ['experience', experience]] as const) {
      if (!list.length) continue;
      await client.query('DELETE FROM portfolio_item WHERE profile_id=$1 AND kind=$2', [profileId, kind]);
      let pos = 0;
      for (const it of list) {
        await client.query(
          `INSERT INTO portfolio_item (profile_id, kind, title, org, location, dates, details, position) VALUES ($1,$2,$3,$4,$5,$6,$7,$8)`,
          [profileId, kind, it.title, it.org, it.location, it.dates, JSON.stringify(it.details), pos++]);
      }
    }
    // Skills are kept if none were found. The status follows the roles, so it is only refreshed
    // when experience was read (an empty status then correctly clears an ended role).
    await client.query(
      `UPDATE profile SET
         skills = CASE WHEN $1::boolean THEN $2::jsonb ELSE skills END,
         status = CASE WHEN $3::boolean THEN $4::text ELSE status END,
         status_at = CASE WHEN NOT $3::boolean THEN status_at WHEN $4::text IS NULL THEN NULL ELSE now() END,
         headline=COALESCE(NULLIF(headline,''), $5::text), bio=COALESCE(NULLIF(bio,''), $6::text) WHERE id=$7`,
      [skills.length > 0, JSON.stringify(skills), experience.length > 0, status, clip(p.headline, 120), clip(p.summary, 500), profileId]);

    let added = 0;
    const have = new Set((await client.query('SELECT lower(title) AS t FROM project WHERE profile_id=$1', [profileId])).rows.map((r) => r.t));
    const existing = have.size;
    let pos = (await client.query('SELECT COALESCE(MAX(position)+1,0) AS n FROM project WHERE profile_id=$1', [profileId])).rows[0].n;
    for (const x of withFeatures) {
      if (have.has(x.title.toLowerCase()) || existing + added >= 20) continue;
      await client.query(
        `INSERT INTO project (profile_id, title, description, url, features, position) VALUES ($1,$2,$3,$4,$5,$6)`,
        [profileId, x.title, x.description, x.url, JSON.stringify(x.features), pos++]);
      have.add(x.title.toLowerCase()); added++;
    }
    await client.query('COMMIT');
    return { skills: skills.length, education: education.length, experience: experience.length, projects: added, status: experience.length > 0 && !!status };
  } catch (e) {
    await client.query('ROLLBACK');
    throw e;
  } finally {
    client.release();
  }
}
