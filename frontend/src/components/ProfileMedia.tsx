import { ChangeEvent, useEffect, useState } from 'react';
import { api, ImageKind, imageSrc, presetUrl, Presets } from '../api';
import Icon from './Icons';

const LIMIT: Record<ImageKind, number> = { avatar: 1024 * 1024, banner: 2 * 1024 * 1024 };
const TITLE: Record<ImageKind, string> = { avatar: 'Profile picture', banner: 'Banner' };
const nice = (id: string) => id.charAt(0).toUpperCase() + id.slice(1);

/**
 * Profile picture + banner, inside the account section. Each one is either an upload of the user's own
 * or one of devdeck's stock images; both save immediately (no Save button needed).
 * `onChange` tells the dashboard so the sidebar avatar updates straight away.
 */
export default function ProfileMedia({ enabled, username, onMessage, onChange }: {
  enabled: boolean; username: string; onMessage: (m: string) => void;
  onChange?: (kind: ImageKind, has: boolean) => void;
}) {
  const [bust, setBust] = useState<Record<ImageKind, string | number>>({ avatar: '', banner: '' }); // forces the preview <img> to reload after a change
  const [has, setHas] = useState<Record<ImageKind, boolean>>({ avatar: false, banner: false });
  const [picked, setPicked] = useState<Record<ImageKind, string | null>>({ avatar: null, banner: null });
  const [presets, setPresets] = useState<Presets>({ avatar: [], banner: [] });
  const [saving, setSaving] = useState<ImageKind | null>(null);

  useEffect(() => { api.presets().then(setPresets).catch(() => {}); }, []);
  useEffect(() => {
    if (!enabled) return;
    api.card(username).then((c) => {
      setHas({ avatar: !!c.hasAvatar, banner: !!c.hasBanner });
      setBust({ avatar: c.avatarVersion ?? '', banner: c.bannerVersion ?? '' });
    }).catch(() => {});
    api.getProfile().then(({ profile }) => profile && setPicked({ avatar: profile.avatar_preset ?? null, banner: profile.banner_preset ?? null })).catch(() => {});
  }, [enabled, username]);

  const changed = (kind: ImageKind, now: boolean, preset: string | null) => {
    setHas((h) => ({ ...h, [kind]: now }));
    setPicked((p) => ({ ...p, [kind]: preset }));
    setBust((b) => ({ ...b, [kind]: Date.now() }));
    onChange?.(kind, now);
  };

  const upload = (kind: ImageKind) => async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) return onMessage('Use a PNG, JPEG or WebP image.');
    if (file.size > LIMIT[kind]) return onMessage(`That image is over ${LIMIT[kind] / 1024 / 1024} MB.`);
    try { await api.uploadImage(kind, file); changed(kind, true, null); onMessage(`${TITLE[kind]} updated.`); }
    catch (err: any) { onMessage(err.message); }
  };
  const remove = (kind: ImageKind) => async () => {
    try { await api.deleteImage(kind); changed(kind, false, null); }
    catch (err: any) { onMessage(err.message); }
  };
  const choose = (kind: ImageKind, id: string) => async () => {
    setSaving(kind);
    try { await api.setPreset(kind, id); changed(kind, true, id); }
    catch (err: any) { onMessage(err.message); }
    finally { setSaving(null); }
  };

  return (
    <div className="media-embed">
      <span className="label">Photos</span>
      {!enabled && <p className="muted">Save your username below first, then you can add a picture and banner.</p>}
      {(['avatar', 'banner'] as ImageKind[]).map((kind) => (
        <div className="media-kind" key={kind}>
          <div className="project-item">
            <div className="media-current">
              {has[kind]
                ? <img className={`media-preview is-${kind}`} src={imageSrc(username, kind, bust[kind])} alt="" />
                : <div className={`media-preview is-${kind} empty`} aria-hidden="true" />}
              <div>
                <div className="display">{TITLE[kind]}</div>
                <div className="mono muted">
                  {!has[kind] ? 'None yet' : picked[kind] ? `Stock: ${nice(picked[kind]!)}` : 'Your upload'}
                </div>
              </div>
            </div>
            <div className="actions">
              <label className="btn btn-ghost" style={{ cursor: enabled ? 'pointer' : 'not-allowed', opacity: enabled ? 1 : 0.5 }}>
                {has[kind] && !picked[kind] ? 'Replace upload' : 'Upload your own'}
                <input type="file" accept="image/png,image/jpeg,image/webp" hidden disabled={!enabled} onChange={upload(kind)} />
              </label>
              {has[kind] && <button type="button" className="btn btn-ghost" onClick={remove(kind)}>Remove</button>}
            </div>
          </div>
          {presets[kind].length > 0 && (
            <fieldset className={`preset-grid is-${kind}`} disabled={!enabled || saving === kind} aria-busy={saving === kind}>
              <legend className="label">Or pick a {kind === 'avatar' ? 'picture' : 'banner'}</legend>
              {presets[kind].map((id) => (
                <label key={id} className="preset" title={nice(id)}>
                  <input type="radio" name={`preset-${kind}`} value={id} checked={picked[kind] === id} onChange={choose(kind, id)} />
                  <img src={presetUrl(kind, id)} alt="" loading="lazy" width={kind === 'avatar' ? 64 : 150} height={kind === 'avatar' ? 64 : 50} />
                  <span className="sr-only">{nice(id)}</span>
                  <span className="preset-check" aria-hidden="true"><Icon name="check" size={14} /></span>
                </label>
              ))}
            </fieldset>
          )}
        </div>
      ))}
    </div>
  );
}
