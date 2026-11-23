import { useState } from 'react';
import type { Portfolio, PortfolioItem, Project } from '../api';

function timeAgo(iso: string): string {
  const mins = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
  if (mins < 60) return 'just now';
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours} hour${hours === 1 ? '' : 's'} ago`;
  const days = Math.round(hours / 24);
  if (days < 30) return `${days} day${days === 1 ? '' : 's'} ago`;
  const months = Math.round(days / 30);
  if (months < 12) return `${months} month${months === 1 ? '' : 's'} ago`;
  return `${Math.round(months / 12)} year(s) ago`;
}

// "2023 - 2027" reads better as "2023 — 2027"
const prettyDates = (d: string | null) => (d ? d.replace(/\s+[-–]\s+/g, ' — ') : '');

function Rows({ items, bullets }: { items: PortfolioItem[]; bullets: boolean }) {
  return (
    <>
      {items.map((it) => (
        <div className="pf-row" key={it.id}>
          <div className="pf-dates">{prettyDates(it.dates)}</div>
          <div>
            <div className="pf-title">{it.title}{it.org ? ` at ${it.org}` : ''}</div>
            {it.location && <div className="muted">{it.location}</div>}
            {it.details.length > 0 && (bullets
              ? <ul className="pf-list">{it.details.map((d) => <li key={d}>{d}</li>)}</ul>
              : <div className="pf-plain muted">{it.details.map((d) => <div key={d}>{d}</div>)}</div>)}
          </div>
        </div>
      ))}
    </>
  );
}

// Public "About / Writing" section of the card page.
export default function PortfolioView({ portfolio, bio, projects = [] }: { portfolio: Portfolio; bio: string | null; projects?: Project[] }) {
  const [tab, setTab] = useState<'about' | 'writing'>('about');
  const by = (k: string) => portfolio.items.filter((i) => i.kind === k);
  const education = by('education'), experience = by('experience'), writing = by('writing');
  const hasAbout = !!bio || education.length || experience.length || portfolio.skills.length || projects.length;
  if (!portfolio.status && !hasAbout && !writing.length) return null;

  return (
    <section className="pf">
      {portfolio.status && (
        <div className="pf-status">
          <div className="label"><i className="dot" aria-hidden="true" /> Right now{portfolio.status_at ? ` · ${timeAgo(portfolio.status_at)}` : ''}</div>
          <div className="pf-now-text">{portfolio.status}</div>
        </div>
      )}
      {writing.length > 0 && (
        <div className="pf-tabs" role="tablist">
          <button role="tab" aria-selected={tab === 'about'} className={tab === 'about' ? 'on' : ''} onClick={() => setTab('about')}>About</button>
          <button role="tab" aria-selected={tab === 'writing'} className={tab === 'writing' ? 'on' : ''} onClick={() => setTab('writing')}>Writing</button>
        </div>
      )}
      {tab === 'about' || writing.length === 0 ? (
        <>
          {bio && <p className="pf-bio">{bio}</p>}
          {education.length > 0 && <><h2 className="pf-h">Education</h2><Rows items={education} bullets={false} /></>}
          {portfolio.skills.length > 0 && <><h2 className="pf-h">Skills</h2><div className="pf-chips">{portfolio.skills.map((s) => <span className="pf-chip" key={s}>{s}</span>)}</div></>}
          {experience.length > 0 && <><h2 className="pf-h">Work Experience</h2><Rows items={experience} bullets /></>}
          {projects.length > 0 && (
            <>
              <h2 className="pf-h">Side Projects</h2>
              {projects.map((p, i) => (
                <a key={p.id} className="pf-row pf-link" href={p.url ?? undefined} target="_blank" rel="noopener noreferrer">
                  <div className="pf-dates">{String(i + 1).padStart(2, '0')}</div>
                  <div>
                    <div className="pf-title">{p.title}</div>
                    {p.description && <div className="muted">{p.description}</div>}
                    {p.features?.length > 0 && <ul className="pf-list">{p.features.map((f) => <li key={f}>{f}</li>)}</ul>}
                  </div>
                </a>
              ))}
            </>
          )}
        </>
      ) : (
        <div>
          {writing.map((w) => (
            <a key={w.id} className="pf-row pf-link" href={w.url ?? undefined} target="_blank" rel="noopener noreferrer">
              <div className="pf-dates">{w.dates}</div>
              <div className="pf-title">{w.title}</div>
            </a>
          ))}
        </div>
      )}
    </section>
  );
}
