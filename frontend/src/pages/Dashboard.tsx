import { FormEvent, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, ProfileInput, User } from '../api';
import Logo from '../components/Logo';
import ProjectsEditor from '../components/ProjectsEditor';
import ResumeUpload from '../components/ResumeUpload';
import ProfileMedia from '../components/ProfileMedia';

const empty: ProfileInput = { username: '', headline: '', bio: '', githubUsername: '', leetcodeUsername: '', codeforcesHandle: '' };

function Field({ label, value, onChange, placeholder }: { label: string; value: string; onChange: (v: string) => void; placeholder?: string }) {
  return (
    <label className="field">
      <span className="label">{label}</span>
      <input value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
    </label>
  );
}

export default function Dashboard({ user, onLogout }: { user: User; onLogout: () => void }) {
  const [form, setForm] = useState<ProfileInput>(empty);
  const [hasProfile, setHasProfile] = useState(false);
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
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
          <Link className="side-item" to="/explore"><i className="dot off" />Explore</Link>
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
            <Field label="GitHub" value={form.githubUsername} onChange={set('githubUsername')} placeholder="username" />
            <Field label="LeetCode" value={form.leetcodeUsername} onChange={set('leetcodeUsername')} placeholder="username" />
            <Field label="Codeforces" value={form.codeforcesHandle} onChange={set('codeforcesHandle')} placeholder="handle" />
            <div className="actions"><button className="btn btn-dark" disabled={busy}>Save changes</button></div>
          </section>
        </form>
        <div className="forms">
          <ProjectsEditor enabled={hasProfile} onMessage={setMsg} />
          <ResumeUpload enabled={hasProfile} username={form.username} onMessage={setMsg} />
          <ProfileMedia enabled={hasProfile} username={form.username} onMessage={setMsg} />
        </div>
      </main>
    </div>
  );
}
