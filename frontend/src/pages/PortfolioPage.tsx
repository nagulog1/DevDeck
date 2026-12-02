import { useEffect } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api, CardData, imageSrc } from '../api';
import { useCached } from '../cache';
import Logo from '../components/Logo';
import PortfolioView from '../components/PortfolioView';
import { useReveal } from '../motion';
import { PortfolioSkeleton } from '../components/Skeleton';

// A person's own portfolio page, built from their resume and profile, in DevDeck's visual style.
export default function PortfolioPage() {
  const { username = '' } = useParams();
  // Shows the portfolio from the last visit at once and refreshes it quietly. Only public profiles are kept.
  const { data, error } = useCached<CardData>(`card:${username}`, () => api.card(username), { keep: (d) => d.profile.is_public });


  useEffect(() => {
    if (data) document.title = `${data.profile.name} · Portfolio`;
    return () => { document.title = 'DevDeck'; };
  }, [data]);

  useReveal('.pfx .pf-status, .pfx .pf-bio, .pfx .pf-h, .pfx .pf-row, .pfx .pf-chips, .pfx-foot');

  const u = encodeURIComponent(username);
  const p = data?.profile;
  const links = p ? [
    p.github_username && { label: 'GitHub', href: `https://github.com/${encodeURIComponent(p.github_username)}` },
    p.leetcode_username && { label: 'LeetCode', href: `https://leetcode.com/u/${encodeURIComponent(p.leetcode_username)}` },
    p.codeforces_handle && { label: 'Codeforces', href: `https://codeforces.com/profile/${encodeURIComponent(p.codeforces_handle)}` },
    data?.hasResume && { label: 'Resume', href: `/api/u/${u}/resume` },
  ].filter(Boolean) as { label: string; href: string }[] : [];
  const empty = !data?.portfolio?.items.length && !data?.portfolio?.skills.length && !data?.projects.length && !p?.bio && !data?.portfolio?.status;

  return (
    <div className="shell">
      <header className="nav">
        <Logo />
        <Link className="btn btn-ghost" to={`/u/${u}`}>View card</Link>
      </header>
      <main className="stage pfx">
        {error && <div className="label">{error}</div>}
        {!data && !error && <PortfolioSkeleton />}
        {data && p && (
          <>
            {!p.is_public && (
              <p className="notice private-note" role="status">Only you can see this portfolio: your profile is private. Change it in Dashboard → Account.</p>
            )}
            {data.hasBanner && <img className="pfx-banner" src={imageSrc(u, 'banner', data.bannerVersion)} alt="" />}
            <header className="pfx-head">
              {data.hasAvatar
                ? <img className="avatar" src={imageSrc(u, 'avatar', data.avatarVersion)} alt="" />
                : <div className="avatar display" aria-hidden="true">{p.name.slice(0, 1)}</div>}
              <div>
                <h1 className="display pfx-name">{p.name}</h1>
                {p.headline && <div className="pfx-sub">{p.headline}</div>}
              </div>
            </header>
            {links.length > 0 && (
              <nav className="pfx-links">
                {links.map((l) => <a key={l.label} href={l.href} target="_blank" rel="noopener noreferrer">{l.label}</a>)}
              </nav>
            )}
            {data.portfolio && <PortfolioView portfolio={data.portfolio} bio={p.bio} projects={data.projects} />}
            {empty && <p className="muted" style={{ marginTop: 40 }}>This portfolio is still empty.</p>}
            <footer className="pfx-foot label">Made with devdeck</footer>
          </>
        )}
      </main>
    </div>
  );
}
