import { useEffect, useState } from 'react';
import { api } from '../api';

type Setting = 'isPublic' | 'resumePublic';
const COLUMN = { isPublic: 'is_public', resumePublic: 'resume_public' } as const;

// A privacy switch that saves as soon as it is flipped.
export default function VisibilitySwitch({ setting, enabled, label, help, onMessage }: {
  setting: Setting; enabled: boolean; label: string; help: string; onMessage: (m: string) => void;
}) {
  const [on, setOn] = useState<boolean | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!enabled) return;
    api.getProfile().then(({ profile }) => setOn(!!profile?.[COLUMN[setting]])).catch(() => setOn(null));
  }, [enabled, setting]);

  const flip = async (next: boolean) => {
    setSaving(true);
    try {
      const r = await api.setVisibility({ [setting]: next });
      setOn(r[COLUMN[setting]]);
      onMessage('Privacy setting saved.');
    } catch (err: any) { onMessage(err.message); }
    finally { setSaving(false); }
  };

  return (
    <label className="switch">
      <input type="checkbox" checked={!!on} disabled={!enabled || on === null || saving} onChange={(e) => flip(e.target.checked)} />
      <span>
        <span className="display">{label}</span>
        <span className="muted switch-help">{help}</span>
      </span>
    </label>
  );
}
