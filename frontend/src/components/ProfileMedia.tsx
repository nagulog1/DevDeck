import { ChangeEvent, useEffect, useState } from 'react';
import { api } from '../api';

type Kind = 'avatar' | 'banner';
const LIMIT: Record<Kind, number> = { avatar: 1024 * 1024, banner: 2 * 1024 * 1024 };

// Avatar + banner uploads, shown inside the account section (they upload immediately, no Save needed).
export default function ProfileMedia({ enabled, username, onMessage }: { enabled: boolean; username: string; onMessage: (m: string) => void }) {
  const [bust, setBust] = useState(0); // forces the preview <img> to reload after an upload
  const [has, setHas] = useState<Record<Kind, boolean>>({ avatar: false, banner: false });

  useEffect(() => {
    if (!enabled) return;
    api.card(username).then((c) => setHas({ avatar: !!c.hasAvatar, banner: !!c.hasBanner })).catch(() => {});
  }, [enabled, username]);

  const pick = (kind: Kind) => async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) return onMessage('Use a PNG, JPEG or WebP image.');
    if (file.size > LIMIT[kind]) return onMessage(`That image is over ${LIMIT[kind] / 1024 / 1024} MB.`);
    try { await api.uploadImage(kind, file); setHas((h) => ({ ...h, [kind]: true })); setBust(Date.now()); onMessage(`${kind} updated.`); }
    catch (err: any) { onMessage(err.message); }
  };
  const remove = (kind: Kind) => async () => {
    try { await api.deleteImage(kind); setHas((h) => ({ ...h, [kind]: false })); }
    catch (err: any) { onMessage(err.message); }
  };

  return (
    <div className="media-embed">
      <span className="label">Photos</span>
      {!enabled && <p className="muted">Save your username below first, then you can add a picture and banner.</p>}
      {(['avatar', 'banner'] as Kind[]).map((kind) => (
        <div className="project-item" key={kind}>
          <div style={{ display: 'flex', gap: 16, alignItems: 'center' }}>
            {has[kind] && <img src={`/api/u/${username}/image/${kind}?v=${bust}`} alt="" style={{ height: 56, borderRadius: kind === 'avatar' ? '50%' : 8, objectFit: 'cover', width: kind === 'avatar' ? 56 : 140 }} />}
            <div>
              <div className="display">{kind === 'avatar' ? 'Profile picture' : 'Banner'}</div>
              <div className="mono muted">PNG, JPEG or WebP · max {LIMIT[kind] / 1024 / 1024} MB</div>
            </div>
          </div>
          <div className="actions">
            <label className="btn btn-ghost" style={{ cursor: 'pointer', opacity: enabled ? 1 : 0.5 }}>
              {has[kind] ? 'Replace' : 'Upload'}
              <input type="file" accept="image/png,image/jpeg,image/webp" hidden disabled={!enabled} onChange={pick(kind)} />
            </label>
            {has[kind] && <button type="button" className="btn btn-ghost" onClick={remove(kind)}>Remove</button>}
          </div>
        </div>
      ))}
    </div>
  );
}
