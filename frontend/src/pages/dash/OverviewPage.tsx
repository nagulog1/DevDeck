import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../api';
import { useDash } from './context';

// A short setup checklist that links to each dashboard page.
export default function OverviewPage() {
  const { user, form, hasProfile, media } = useDash();
  const [hasResume, setHasResume] = useState<boolean | null>(null);

  useEffect(() => {
    if (!hasProfile) { setHasResume(false); return; }
    api.getResume().then((r) => setHasResume(!!r.resume)).catch(() => setHasResume(false));
  }, [hasProfile]);

  const linked = !!(form.githubUsername || form.leetcodeUsername || form.codeforcesHandle);
  const steps = [
    { to: 'account', done: hasProfile, title: 'Set up your account', text: 'Name, picture, banner, username, headline and bio.' },
    { to: 'resume', done: !!hasResume, title: 'Upload your resume', text: 'Your portfolio is filled in from it automatically.' },
    { to: 'connections', done: linked, title: 'Link your coding accounts', text: 'GitHub, LeetCode and Codeforces stats on your card.' },
    { to: 'projects', done: null, title: 'Add a project (optional)', text: 'Link a GitHub repo to show its key features.' },
  ];

  return (
    <section className="projects-editor">
      {hasProfile && (
        <div className="dash-hero">
          {media.banner
            ? <img className="dash-hero-banner" src={`/api/u/${form.username}/image/banner?v=${media.v}`} alt="" />
            : <Link className="dash-hero-banner empty label" to="account">Pick a banner in Account</Link>}
          <div className="dash-hero-who">
            {media.avatar
              ? <img className="avatar" src={`/api/u/${form.username}/image/avatar?v=${media.v}`} alt="" />
              : <div className="avatar display" aria-hidden="true">{user.name.slice(0, 1)}</div>}
          </div>
        </div>
      )}
      <h2 className="display">Hi {user.name.split(' ')[0]}</h2>
      <p className="muted">Finish these steps to build your portfolio.</p>
      {steps.map((s) => (
        <Link key={s.to} to={s.to} className="project-item" style={{ textDecoration: 'none', color: 'inherit' }}>
          <div>
            <div className="display">{s.title}</div>
            <div className="muted">{s.text}</div>
          </div>
          <span className="mono muted">{s.done === null ? '' : s.done ? 'Done' : 'To do'}</span>
        </Link>
      ))}
      {hasProfile && (
        <div className="actions">
          <Link className="btn btn-dark" to={`/p/${form.username}`}>View portfolio</Link>
          <Link className="btn btn-ghost" to={`/u/${form.username}`}>View card</Link>
        </div>
      )}
    </section>
  );
}
