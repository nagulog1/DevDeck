import { FormEvent, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, Badge, Project, ProfileInput, User } from '../api';
import Logo from '../components/Logo';
import ThemeToggle from '../components/ThemeToggle';

const empty: ProfileInput = { username: '', headline: '', bio: '', githubUsername: '', leetcodeUsername: '', codeforcesHandle: '' };

function Field({ label, value, onChange, placeholder, platform }: {
  label: string; value: string; onChange: (v: string) => void; placeholder?: string;
  platform?: 'github' | 'leetcode' | 'codeforces';
}) {
  // For account fields, check the username exists once the user leaves the field.
  const [state, setState] = useState<'idle' | 'checking' | 'ok' | 'bad'>('idle');
  const verify = async () => {
    if (!platform || !value.trim()) return setState('idle');
    setState('checking');
    try { setState((await api.check(platform, value.trim())).valid ? 'ok' : 'bad'); } catch { setState('idle'); }
  };
  return (
    <label className="field">
      <span className="label">{label}</span>
      <input value={value} placeholder={placeholder} onBlur={verify}
        onChange={(e) => { onChange(e.target.value); setState('idle'); }} />
      {state !== 'idle' && (
        <span className={`check ${state}`} role="status">
          {state === 'checking' ? 'Checking...' : state === 'ok' ? 'Found' : 'Not found on ' + label}
        </span>
      )}
    </label>
  );
}

export default function Dashboard({ user, onLogout }: { user: User; onLogout: () => void }) {
  const [form, setForm] = useState<ProfileInput>(empty);
  const [hasProfile, setHasProfile] = useState(false);
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const [projects, setProjects] = useState<Project[]>([]);
  const [badges, setBadges] = useState<Badge[]>([]);
  const [np, setNp] = useState({ title: '', description: '', url: '' });
  const [nb, setNb] = useState('');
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

  useEffect(() => {
    api.projects().then((r) => setProjects(r.projects)).catch(() => {});
    api.badges().then((r) => setBadges(r.badges)).catch(() => {});
  }, [hasProfile]);

  const run = async (fn: () => Promise<void>) => {
    setMsg('');
    try { await fn(); } catch (err: any) { setMsg(err.message); }
  };
  const addProject = (e: FormEvent) => { e.preventDefault(); run(async () => {
    const { project } = await api.addProject(np);
    setProjects((p) => [...p, project]); setNp({ title: '', description: '', url: '' });
  }); };
  const addBadge = (e: FormEvent) => { e.preventDefault(); run(async () => {
    const { badge } = await api.addBadge(nb);
    setBadges((b) => [badge, ...b]); setNb('');
  }); };

  const save = async (e: FormEvent) => {
    e.preventDefault(); setBusy(true); setMsg('');
    try { await api.saveProfile(form); setHasProfile(true); setMsg('Saved.'); }
    catch (err: any) { setMsg(err.message); }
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

  return (
    <div className="dash">
      <aside className="side">
        <Logo to="/dashboard" />
        <nav className="side-nav">
          <span className="side-item active"><i className="dot" />Overview</span>
          {hasProfile && <Link className="side-item" to={`/u/${form.username}`}><i className="dot off" />Public card</Link>}
          <Link className="side-item" to="/community"><i className="dot off" />Community</Link>
          <ThemeToggle />
        </nav>
        <div className="side-user">
          <div className="avatar sm display">{user.name.slice(0, 1)}</div>
          <div><div>{user.name}</div><button className="link label" onClick={logout}>Log out</button></div>
        </div>
      </aside>
      <main className="dash-main">
        <header className="dash-head">
          <div>
            <div className="label">Overview</div>
            <h1 className="display dash-title">Your card</h1>
          </div>
          <div className="actions">
            <button className="btn btn-ghost" onClick={sync} disabled={busy || !hasProfile}>Sync now</button>
            {hasProfile && <Link className="btn btn-dark" to={`/u/${form.username}`}>View card</Link>}
          </div>
        </header>
        {msg && <div className="notice mono" role="status">{msg}</div>}
        <form className="forms" onSubmit={save}>
          <section>
            <h2 className="display">Profile</h2>
            <p className="muted">Shown at the top of your card.</p>
            <Field label="Username" value={form.username} onChange={set('username')} placeholder="your-handle" />
            <Field label="Headline" value={form.headline} onChange={set('headline')} placeholder="Full-stack developer" />
            <Field label="Bio" value={form.bio} onChange={set('bio')} placeholder="One or two sentences" />
          </section>
          <section>
            <h2 className="display">Linked accounts</h2>
            <p className="muted">We read public stats only.</p>
            <Field platform="github" label="GitHub" value={form.githubUsername} onChange={set('githubUsername')} placeholder="username" />
            <Field platform="leetcode" label="LeetCode" value={form.leetcodeUsername} onChange={set('leetcodeUsername')} placeholder="username" />
            <Field platform="codeforces" label="Codeforces" value={form.codeforcesHandle} onChange={set('codeforcesHandle')} placeholder="handle" />
            <div className="actions"><button className="btn btn-dark" disabled={busy}>Save changes</button></div>
          </section>
        </form>

        {hasProfile ? (
          <div className="forms">
            <section>
              <h2 className="display">Projects</h2>
              <p className="muted">Up to 12, shown under your card.</p>
              <ul className="rows">
                {projects.map((p) => (
                  <li key={p.id}>
                    <span><strong>{p.title}</strong><br /><span className="muted">{p.description}</span></span>
                    <button className="link label" onClick={() => run(async () => { await api.deleteProject(p.id); setProjects((x) => x.filter((y) => y.id !== p.id)); })}>Remove</button>
                  </li>
                ))}
              </ul>
              <div className="actions">
                <button className="btn btn-ghost" onClick={() => run(async () => {
                  const { added } = await api.importGithub();
                  setProjects((await api.projects()).projects);
                  setMsg(added ? `Imported ${added} repo${added === 1 ? '' : 's'} from GitHub.` : 'Nothing new to import.');
                })}>Import from GitHub</button>
              </div>
              <form className="inline-form" onSubmit={addProject}>
                <Field label="Title" value={np.title} onChange={(v) => setNp({ ...np, title: v })} placeholder="Project name" />
                <Field label="Description" value={np.description} onChange={(v) => setNp({ ...np, description: v })} placeholder="One line" />
                <Field label="Link" value={np.url} onChange={(v) => setNp({ ...np, url: v })} placeholder="https://" />
                <div className="actions"><button className="btn btn-ghost" disabled={!np.title.trim()}>Add project</button></div>
              </form>
            </section>
            <section>
              <h2 className="display">Badges</h2>
              <p className="muted">Short labels for achievements.</p>
              <ul className="rows">
                {badges.map((b) => (
                  <li key={b.id}>
                    <span>{b.label}</span>
                    <button className="link label" onClick={() => run(async () => { await api.deleteBadge(b.id); setBadges((x) => x.filter((y) => y.id !== b.id)); })}>Remove</button>
                  </li>
                ))}
              </ul>
              <form className="inline-form" onSubmit={addBadge}>
                <Field label="Badge" value={nb} onChange={setNb} placeholder="e.g. 100 Days of Code" />
                <div className="actions"><button className="btn btn-ghost" disabled={!nb.trim()}>Add badge</button></div>
              </form>
            </section>
          </div>
        ) : (
          <p className="muted">Save your profile to add projects and badges.</p>
        )}
      </main>
    </div>
  );
}
