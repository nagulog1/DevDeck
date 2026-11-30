import { FormEvent, useCallback, useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { api, ImageKind, ProfileInput, User } from '../api';
import Icon, { IconName } from '../components/Icons';
import Logo from '../components/Logo';
import type { DashCtx, DashMedia } from './dash/context';

const empty: ProfileInput = { username: '', headline: '', bio: '', githubUsername: '', leetcodeUsername: '', codeforcesHandle: '' };

const NAV: { to: string; label: string; end: boolean; icon: IconName }[] = [
  { to: '/dashboard', label: 'Overview', end: true, icon: 'overview' },
  { to: '/dashboard/account', label: 'Account', end: false, icon: 'account' },
  { to: '/dashboard/resume', label: 'Resume', end: false, icon: 'resume' },
  { to: '/dashboard/connections', label: 'Linked accounts', end: false, icon: 'connections' },
  { to: '/dashboard/projects', label: 'Projects', end: false, icon: 'projects' },
];

// Sidebar: on wider screens it collapses to an icon rail and the choice is remembered in this browser.
// On a phone it is always a rail, and the toggle slides the full menu over the page instead.
const SIDEBAR_KEY = 'devdeck.sidebar';
const PHONE = '(max-width: 760px)';
const readCollapsed = () => { try { return localStorage.getItem(SIDEBAR_KEY) === 'collapsed'; } catch { return false; } };
function useMedia(query: string) {
  const [match, setMatch] = useState(() => typeof window !== 'undefined' && window.matchMedia(query).matches);
  useEffect(() => {
    const mq = window.matchMedia(query);
    const on = () => setMatch(mq.matches);
    on(); mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, [query]);
  return match;
}
const TITLES: Record<string, string> = { '': 'Overview', account: 'Account', resume: 'Resume', connections: 'Linked accounts', projects: 'Projects' };

// Shell for every dashboard page: sidebar, header actions and the state the pages share.
export default function Dashboard({ user, onLogout, onUserChange }: { user: User; onLogout: () => void; onUserChange: (u: User) => void }) {
  const [form, setForm] = useState<ProfileInput>(empty);
  const [name, setName] = useState(user.name);
  const [hasProfile, setHasProfile] = useState(false);
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const [media, setMedia] = useState<DashMedia>({ avatar: false, banner: false, v: 0 });
  const [collapsed, setCollapsed] = useState(readCollapsed);
  const [drawer, setDrawer] = useState(false);
  const isPhone = useMedia(PHONE);
  const open = isPhone ? drawer : !collapsed;
  const toggleRef = useRef<HTMLButtonElement>(null);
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
      api.card(profile.username).then((c) => setMedia((m) => ({ ...m, avatar: !!c.hasAvatar, banner: !!c.hasBanner,
        v: `${c.avatarVersion ?? ''}.${c.bannerVersion ?? ''}` }))).catch(() => {});
    });
  }, []);

  // A message belongs to the page it was shown on; the phone menu closes once you pick a page.
  useEffect(() => { setMsg(''); setDrawer(false); }, [pathname]);
  useEffect(() => { if (!isPhone) setDrawer(false); }, [isPhone]);

  // Escape closes the phone menu and puts focus back on the button that opened it.
  useEffect(() => {
    if (!isPhone || !drawer) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') { setDrawer(false); toggleRef.current?.focus(); } };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [isPhone, drawer]);

  const toggle = () => {
    if (isPhone) return setDrawer((d) => !d);
    setCollapsed((c) => {
      try { localStorage.setItem(SIDEBAR_KEY, c ? 'expanded' : 'collapsed'); } catch { /* private mode: just don't remember */ }
      return !c;
    });
  };
  const onMediaChange = useCallback((kind: ImageKind, has: boolean) => setMedia((m) => ({ ...m, [kind]: has, v: Date.now() })), []);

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

  const ctx: DashCtx = { user, form, set, name, setName, hasProfile, busy, save, sync, setMsg, media, onMediaChange };
  const title = TITLES[pathname.split('/')[2] ?? ''] ?? 'Dashboard';

  const item = (icon: IconName, label: string) => <><Icon name={icon} /><span className="side-label">{label}</span></>;
  const avatar = media.avatar && hasProfile
    ? <img className="avatar sm" src={`/api/u/${form.username}/image/avatar?v=${media.v}`} alt="" />
    : <div className="avatar sm display">{user.name.slice(0, 1)}</div>;

  return (
    <div className={`dash ${open ? 'side-open' : 'side-collapsed'}`}>
      <aside className="side" aria-label="Sidebar">
        <div className="side-top">
          <Logo to="/dashboard" />
          <button ref={toggleRef} type="button" className="side-toggle" onClick={toggle}
            aria-expanded={open} aria-controls="dash-nav" aria-label={open ? (isPhone ? 'Close menu' : 'Collapse sidebar') : (isPhone ? 'Open menu' : 'Expand sidebar')}
            title={open ? 'Collapse sidebar' : 'Expand sidebar'}>
            <Icon name={open ? 'collapse' : 'expand'} />
          </button>
        </div>
        <nav id="dash-nav" className="side-nav" aria-label="Dashboard">
          {NAV.map((n) => (
            <NavLink key={n.to} to={n.to} end={n.end} className={({ isActive }) => `side-item${isActive ? ' active' : ''}`}>
              {item(n.icon, n.label)}
            </NavLink>
          ))}
          <hr className="side-rule" />
          {hasProfile && <Link className="side-item" to={`/p/${form.username}`}>{item('portfolio', 'My portfolio')}</Link>}
          {hasProfile && <Link className="side-item" to={`/u/${form.username}`}>{item('card', 'Public card')}</Link>}
          <Link className="side-item" to="/explore">{item('explore', 'Explore')}</Link>
        </nav>
        <div className="side-user">
          <Link to="/dashboard/account" className="side-user-link" aria-label="Open account settings">{avatar}</Link>
          <div className="side-user-text">
            <Link to="/dashboard/account" className="side-user-link">{user.name}</Link>
            <div><button className="link label" onClick={logout}>Log out</button></div>
          </div>
          <button type="button" className="side-item side-logout" onClick={logout}>{item('logout', 'Log out')}</button>
        </div>
      </aside>
      {isPhone && drawer && <div className="side-backdrop" onClick={() => setDrawer(false)} aria-hidden="true" />}
      <main className="dash-main" inert={isPhone && drawer}>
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
