import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api, ExploreItem, imageSrc } from '../api';
import Logo from '../components/Logo';
import { useReveal } from '../motion';
import { useCached } from '../cache';
import { ExploreSkeleton } from '../components/Skeleton';

export default function Explore() {
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  // Results seen before (this page of this search) show at once and refresh quietly; new searches wait for typing to pause.
  const { data, error } = useCached(`explore:${page}:${q.trim().toLowerCase()}`, () => api.explore(q, page), { delay: 250 });
  const items: ExploreItem[] = data?.profiles ?? [];
  const total = data?.total ?? 0;
  const pageSize = data?.pageSize ?? 12;
  const loaded = data !== undefined || !!error;

  useReveal('.explore-card');

  const pages = Math.max(1, Math.ceil(total / pageSize));
  return (
    <div className="shell">
      <header className="nav"><Logo /><Link className="btn btn-dark" to="/login">Make your card</Link></header>
      <main className="stage" style={{ alignItems: 'stretch' }}>
        <h1 className="display dash-title">Explore</h1>
        <label className="field">
          <span className="label">Search developers</span>
          <input value={q} placeholder="name, username or headline" onChange={(e) => { setQ(e.target.value); setPage(1); }} />
        </label>
        {error && <div className="notice mono">{error}</div>}
        {!loaded && <ExploreSkeleton />}
        <div className="explore-grid">
          {items.map((p) => (
            <Link key={p.username} to={`/u/${p.username}`} className="explore-card">
              {p.has_avatar
                ? <img className="avatar sm" src={imageSrc(p.username, 'avatar', p.avatar_version)} alt="" />
                : <div className="avatar sm display">{p.name.slice(0, 1)}</div>}
              <div>
                <div className="display">{p.name}</div>
                <div className="mono muted">@{p.username}</div>
                {p.headline && <div className="muted">{p.headline}</div>}
                <div className="mono muted">
                  {p.stars != null && `${p.stars} stars `}{p.solved != null && `${p.solved} solved`}
                </div>
              </div>
            </Link>
          ))}
        </div>
        {loaded && items.length === 0 && !error && <div className="label">No profiles found</div>}
        {pages > 1 && (
          <div className="actions">
            <button className="btn btn-ghost" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button>
            <span className="label" style={{ alignSelf: 'center' }}>Page {page} of {pages}</span>
            <button className="btn btn-ghost" disabled={page >= pages} onClick={() => setPage(page + 1)}>Next</button>
          </div>
        )}
      </main>
    </div>
  );
}
