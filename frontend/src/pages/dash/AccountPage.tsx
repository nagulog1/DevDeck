import Field from '../../components/Field';
import ProfileMedia from '../../components/ProfileMedia';
import { useDash } from './context';

export default function AccountPage() {
  const { form, set, name, setName, hasProfile, busy, save, setMsg } = useDash();
  return (
    <form className="forms" onSubmit={save}>
      <section>
        <h2 className="display">Your details</h2>
        <p className="muted">Your name, photos and the details shown on your card and portfolio.</p>
        <Field label="Name" value={name} onChange={setName} placeholder="Your full name" />
        <ProfileMedia enabled={hasProfile} username={form.username} onMessage={setMsg} />
        <Field label="Username (lowercase letters, numbers, - and _)" value={form.username} onChange={set('username')} placeholder="your-handle" />
        <Field label="Headline" value={form.headline} onChange={set('headline')} placeholder="Full-stack developer" />
        <Field label="Bio" value={form.bio} onChange={set('bio')} placeholder="One or two sentences" />
        <div className="actions"><button className="btn btn-dark" disabled={busy}>Save changes</button></div>
      </section>
    </form>
  );
}
