import { forwardRef } from 'react';
import type { CardData } from '../api';
import QrCode from './QrCode';

const initials = (name: string) => name.split(/\s+/).map((w) => w[0]).slice(0, 2).join('').toUpperCase();

function statOf(data: CardData, p: string) { return data.stats.find((s) => s.platform === p)?.data; }

const CardView = forwardRef<HTMLDivElement, { data: CardData }>(({ data }, ref) => {
  const { profile } = data;
  const portfolioUrl = `${window.location.origin}/p/${encodeURIComponent(profile.username)}`;
  const gh = statOf(data, 'github');
  const lc = statOf(data, 'leetcode');
  const cf = statOf(data, 'codeforces');
  const featured = data.projects.filter((p) => p.features?.length).slice(0, 2);
  const cols = [
    gh && { n: gh.publicRepos, label: 'GitHub repos', sub: `${gh.totalStars} stars` },
    lc && { n: lc.solved, label: 'LeetCode solved', sub: `${lc.medium} medium, ${lc.hard} hard` },
    cf && { n: cf.rating ?? '--', label: 'Codeforces rating', sub: cf.rank ?? 'unrated' },
  ].filter(Boolean) as { n: number | string; label: string; sub: string }[];

  return (
    <div ref={ref} className="ticket">
      <div className="ticket-main">
        {data.hasBanner && <img className="ticket-banner" src={`/api/u/${encodeURIComponent(profile.username)}/image/banner`} alt="" crossOrigin="anonymous" />}
        <div className="ticket-top"><span className="label ink">Devdeck pass</span><span className="label">@{profile.username}</span></div>
        <div className="ticket-id">
          <h1 className="display ticket-name">{profile.name}</h1>
          {profile.headline && <div className="mono ticket-headline">{profile.headline}</div>}
          {profile.bio && <p className="ticket-bio">{profile.bio}</p>}
        </div>
        {cols.length > 0 ? (
          <div className="ticket-stats">
            {cols.map((c) => (
              <div className="stat" key={c.label}>
                <div className="display stat-n">{c.n}</div>
                <div className="label">{c.label}</div>
                <div className="mono stat-sub">{c.sub}</div>
              </div>
            ))}
          </div>
        ) : (
          <div className="label ticket-empty">No stats synced yet</div>
        )}
        {featured.length > 0 && (
          <div className="ticket-projects">
            {featured.map((p) => (
              <div className="ticket-project" key={p.id}>
                <div className="label ink">{p.title}</div>
                <ul className="mono">{p.features.map((f) => <li key={f}>{f}</li>)}</ul>
              </div>
            ))}
          </div>
        )}
      </div>
      <div className="perforation" aria-hidden="true" />
      <div className="ticket-stub">
        {data.hasAvatar
          ? <img className="avatar display" src={`/api/u/${encodeURIComponent(profile.username)}/image/avatar`} alt="" crossOrigin="anonymous" style={{ objectFit: 'cover' }} />
          : <div className="avatar display" aria-hidden="true">{initials(profile.name)}</div>}
        <QrCode value={portfolioUrl} />
        <div>
          <div className="label">Scan for portfolio</div>
          <div className="mono ink">{window.location.host}/p/{profile.username}</div>
        </div>
      </div>
    </div>
  );
});
export default CardView;
