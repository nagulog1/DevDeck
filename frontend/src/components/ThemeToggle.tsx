import { useEffect, useState } from 'react';

type Mode = 'light' | 'dark' | 'system';
const KEY = 'devdeck-theme';

function apply(mode: Mode) {
  if (mode === 'system') document.documentElement.removeAttribute('data-theme');
  else document.documentElement.setAttribute('data-theme', mode);
}
const read = (): Mode => {
  try { const v = localStorage.getItem(KEY); if (v === 'light' || v === 'dark') return v; } catch { /* storage unavailable */ }
  return 'system';
};

export default function ThemeToggle() {
  const [mode, setMode] = useState<Mode>(read);
  useEffect(() => {
    apply(mode);
    try { mode === 'system' ? localStorage.removeItem(KEY) : localStorage.setItem(KEY, mode); } catch { /* ignore */ }
  }, [mode]);
  return (
    <div className="theme" role="group" aria-label="Theme">
      {(['light', 'dark', 'system'] as Mode[]).map((m) => (
        <button key={m} className={m === mode ? 'on' : ''} aria-pressed={m === mode} onClick={() => setMode(m)}>{m}</button>
      ))}
    </div>
  );
}
