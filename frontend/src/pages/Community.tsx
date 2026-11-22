import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, Member } from '../api';
import Logo from '../components/Logo';
import ThemeToggle from '../components/ThemeToggle';

const joined = (iso: string) => {
  const days = Math.floor((Date.now() - new Date(iso).getTime()) / 86_400_000);
  if (days < 1) return 'Joined today';
  if (days < 30) return `Joined ${days} day${days === 1 ? '' : 's'} ago`;
  return `Joined ${Math.floor(days / 30)} month${days < 60 ? '' : 's'} ago`;
};

export default function Community() {
  const [tab, setTab] = useState<'new' | 'all'>('new');
  const [members, setMembers] = useState<Member[] | null>(null);
  useEffect(() => { setMembers(null); api.community(tab).then((r) => setMembers(r.members)).catch(() => setMembers([])); }, [tab]);

  return (
    <div className="shell">
      <header className="nav"><Logo /><ThemeToggle /></header>
      <main className="stage">
        <h1 className="display dash-title">Community</h1>
        <div className="tabs" role="tablist">
          {(['new', 'all'] as const).map((t) => (
            <button key={t} role="tab" aria-selected={tab === t} className={tab === t ? 'on' : ''} onClick={() => setTab(t)}>{t}</button>
          ))}
        </div>
        {members === null && <div className="label">Loading</div>}
        {members?.length === 0 && <div className="label">No cards yet</div>}
        <ul className="rows">
          {members?.map((m) => (
            <li key={m.username}>
              <Link to={`/u/${m.username}`} className="member">
                <span className="avatar sm display" aria-hidden="true">{m.name.slice(0, 1).toUpperCase()}</span>
                <span><strong>{m.name}</strong><br /><span className="muted mono">{joined(m.created_at)}</span></span>
              </Link>
            </li>
          ))}
        </ul>
      </main>
    </div>
  );
}
