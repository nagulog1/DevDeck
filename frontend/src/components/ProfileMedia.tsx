import { ChangeEvent, useEffect, useState } from 'react';
import { api, Analytics } from '../api';

type Kind = 'avatar' | 'banner';
const LIMIT: Record<Kind, number> = { avatar: 1024 * 1024, banner: 2 * 1024 * 1024 };

// Avatar + banner uploads and the "who viewed my card" numbers.
export default function ProfileMedia({ enabled, username, onMessage }: { enabled: boolean; username: string; onMessage: (m: string) => void }) {
  const [stats, setStats] = useState<Analytics | null>(null);
  const [bust, setBust] = useState(0); // forces the preview <img> to reload after an upload
  const [has, setHas] = useState<Record<Kind, boolean>>({ avatar: false, banner: false });

  useEffect(() => {
    if (!enabled) return;
    api.analytics().then(setStats).catch(() => {});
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

  const max = Math.max(1, ...(stats?.daily.map((d) => d.views) ?? [1]));
  return (
    <section className="projects-editor">
      <h2 className="display">Look &amp; reach</h2>
      <p className="muted">A profile picture and banner for your card, and how many people have viewed it.</p>
      {!enabled && <p className="muted">Save your profile first.</p>}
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
      {stats && (
        <div className="views">
          <div><div className="display num">{stats.total}</div><div className="label">Total views</div></div>
          <div><div className="display num">{stats.last7}</div><div className="label">Last 7 days</div></div>
          <div><div className="display num">{stats.last30}</div><div className="label">Last 30 days</div></div>
          <svg width={14 * 12} height={40} role="img" aria-label="Views per day, last 14 days">
            {stats.daily.map((d, i) => <rect key={d.day} x={i * 12} y={40 - Math.max(2, (d.views / max) * 40)} width={9} height={Math.max(2, (d.views / max) * 40)} rx={2} fill="#111"><title>{`${d.day}: ${d.views}`}</title></rect>)}
          </svg>
        </div>
      )}
    </section>
  );
}
