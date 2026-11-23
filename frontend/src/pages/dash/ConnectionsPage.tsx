import Field from '../../components/Field';
import { useDash } from './context';

export default function ConnectionsPage() {
  const { form, set, hasProfile, busy, save, sync } = useDash();
  return (
    <form className="forms" onSubmit={save}>
      <section>
        <h2 className="display">Linked accounts</h2>
        <p className="muted">We read public stats only. After saving, click Sync now to fetch them.</p>
        <Field label="GitHub" value={form.githubUsername} onChange={set('githubUsername')} placeholder="username" />
        <Field label="LeetCode" value={form.leetcodeUsername} onChange={set('leetcodeUsername')} placeholder="username" />
        <Field label="Codeforces" value={form.codeforcesHandle} onChange={set('codeforcesHandle')} placeholder="handle" />
        <div className="actions">
          <button className="btn btn-dark" disabled={busy}>Save changes</button>
          <button type="button" className="btn btn-ghost" onClick={sync} disabled={busy || !hasProfile}>Sync now</button>
        </div>
      </section>
    </form>
  );
}
