import { FormEvent, useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { api, ProfileInput, User } from '../api';
import Logo from '../components/Logo';
import type { DashCtx } from './dash/context';

const empty: ProfileInput = { username: '', headline: '', bio: '', githubUsername: '', leetcodeUsername: '', codeforcesHandle: '' };

const NAV = [
  { to: '/dashboard', label: 'Overview', end: true },
  { to: '/dashboard/account', label: 'Account', end: false },
  { to: '/dashboard/resume', label: 'Resume', end: false },
  { to: '/dashboard/connections', label: 'Linked accounts', end: false },
  { to: '/dashboard/projects', label: 'Projects', end: false },
];
const TITLES: Record<string, string> = { '': 'Overview', account: 'Account', resume: 'Resume', connections: 'Linked accounts', projects: 'Projects' };

// Shell for every dashboard page: sidebar, header actions and the state the pages share.
export default function Dashboard({ user, onLogout, onUserChange }: { user: User; onLogout: () => void; onUserChange: (u: User) => void }) {
  const [form, setForm] = useState<ProfileInput>(empty);
  const [name, setName] = useState(user.name);
  const [hasProfile, setHasProfile] = useState(false);
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const { pathname } = useLocation();
  const set = (k: keyof ProfileInput) => (v: string) => setForm((f) => ({ ...f, [k]: v }));

  useEffect(() => {
    api.getProfile().then(({ profile }) => {
      if (!profile) return;
      setHasProfile(true);
      setForm({
        username: profile.username, headline: profile.headline ?? '', bio: profile.bio ?? '',
        githubUsername: profile.github_username ?? '', leetcodeUsername: profile.leetcode_username ?? '',
        codeforcesHandle: profile.codeforces_handle ?? '',
      });
    });
  }, []);

  // A message belongs to the page it was shown on.
  useEffect(() => { setMsg(''); }, [pathname]);

  const save = async (e: FormEvent) => {
    e.preventDefault(); setBusy(true); setMsg('');
    try {
      // The name is saved first and on its own, so it sticks even if the profile part is rejected.
      if (name.trim() !== user.name) onUserChange((await api.updateAccount(name)).user);
      await api.saveProfile(form); setHasProfile(true); setMsg('Saved.');
    } catch (err: any) { setMsg(err.message); }
    finally { setBusy(false); }
  };
  const sync = async () => {
    setBusy(true); setMsg('');
    try {
      const { results } = await api.sync();
      setMsg(results.map((r) => `${r.platform}: ${r.ok ? 'synced' : r.error}`).join('  /  ') || 'Nothing to sync');
    } catch (err: any) { setMsg(err.message); }
    finally { setBusy(false); }
  };
  const logout = async () => { await api.logout(); onLogout(); };

  const ctx: DashCtx = { user, form, set, name, setName, hasProfile, busy, save, sync, setMsg };
  const title = TITLES[pathname.split('/')[2] ?? ''] ?? 'Dashboard';

  return (
    <div className="dash">
      <aside className="side">
        <Logo to="/dashboard" />
        <nav className="side-nav">
          {NAV.map((n) => (
            <NavLink key={n.to} to={n.to} end={n.end} className={({ isActive }) => `side-item${isActive ? ' active' : ''}`}>
              {({ isActive }) => <><i className={isActive ? 'dot' : 'dot off'} />{n.label}</>}
            </NavLink>
          ))}
          <hr style={{ border: 0, borderTop: '1px solid var(--line)', width: '100%', margin: '8px 0' }} />
          {hasProfile && <Link className="side-item" to={`/p/${form.username}`}><i className="dot off" />My portfolio</Link>}
          {hasProfile && <Link className="side-item" to={`/u/${form.username}`}><i className="dot off" />Public card</Link>}
          <Link className="side-item" to="/explore"><i className="dot off" />Explore</Link>
        </nav>
        <div className="side-user">
          <Link to="/dashboard/account" className="side-user-link" aria-label="Open account settings">
            <div className="avatar sm display">{user.name.slice(0, 1)}</div>
          </Link>
          <div>
            <Link to="/dashboard/account" className="side-user-link">{user.name}</Link>
            <div><button className="link label" onClick={logout}>Log out</button></div>
          </div>
        </div>
      </aside>
      <main className="dash-main">
        <header className="dash-head">
          <div>
            <div className="label">Dashboard</div>
            <h1 className="display dash-title">{title}</h1>
          </div>
          <div className="actions">
            {hasProfile && <Link className="btn btn-ghost" to={`/u/${form.username}`}>View card</Link>}
            {hasProfile && <Link className="btn btn-dark" to={`/p/${form.username}`}>View portfolio</Link>}
          </div>
        </header>
        {msg && <div className="notice mono" role="status">{msg}</div>}
        <Outlet context={ctx} />
      </main>
    </div>
  );
}
