import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../../api';
import Field from '../../components/Field';
import ProfileMedia from '../../components/ProfileMedia';
import VisibilitySwitch from '../../components/VisibilitySwitch';
import { useDash } from './context';

export default function AccountPage() {
  const { form, set, name, setName, hasProfile, busy, save, setMsg, onMediaChange } = useDash();
  const navigate = useNavigate();
  const [confirmText, setConfirmText] = useState('');
  const [deleting, setDeleting] = useState(false);
  const confirmWord = hasProfile ? form.username : 'delete';

  const deleteAccount = async () => {
    if (!confirm('Delete your account and everything in it? This cannot be undone.')) return;
    setDeleting(true);
    try {
      await api.deleteAccount(confirmText.trim());
      navigate('/', { replace: true });
      window.location.reload(); // drop the signed-in state everywhere
    } catch (err: any) { setMsg(err.message); setDeleting(false); }
  };

  return (
    <>
      <form className="forms" onSubmit={save}>
        <section>
          <h2 className="display">Your details</h2>
          <p className="muted">Your name, photos and the details shown on your card and portfolio.</p>
          <Field label="Name" value={name} onChange={setName} placeholder="Your full name" />
          <ProfileMedia enabled={hasProfile} username={form.username} onMessage={setMsg} onChange={onMediaChange} />
          <Field label="Username (lowercase letters, numbers, - and _)" value={form.username} onChange={set('username')} placeholder="your-handle" />
          <Field label="Headline" value={form.headline} onChange={set('headline')} placeholder="Full-stack developer" />
          <Field label="Bio" value={form.bio} onChange={set('bio')} placeholder="One or two sentences" />
          <div className="actions"><button className="btn btn-dark" disabled={busy}>Save changes</button></div>
        </section>
      </form>

      <div className="forms account-block">
        <section>
          <h2 className="display">Privacy</h2>
          <VisibilitySwitch setting="isPublic" enabled={hasProfile} onMessage={setMsg}
            label="Public profile"
            help="Your card and portfolio can be opened by anyone with the link and are listed in Explore. Turn off to hide them; you can still see them yourself." />
        </section>
      </div>

      <div className="forms account-block">
        <section className="danger-zone">
          <h2 className="display">Delete account</h2>
          <p className="muted">Permanently removes your account, profile, resume, photos, projects and stats. This cannot be undone.</p>
          <Field label={`Type ${confirmWord} to confirm`} value={confirmText} onChange={setConfirmText} placeholder={confirmWord} />
          <div className="actions">
            <button type="button" className="btn btn-danger" disabled={deleting || confirmText.trim() !== confirmWord} onClick={deleteAccount}>
              {deleting ? 'Deleting…' : 'Delete my account'}
            </button>
          </div>
        </section>
      </div>
    </>
  );
}
