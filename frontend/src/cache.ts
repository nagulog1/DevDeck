import { useEffect, useRef, useState } from 'react';

// Stale-while-revalidate for public pages: show what was loaded last time straight away, then fetch
// again quietly and swap in the new answer only if it changed. Kept in memory for this tab and in
// localStorage for later visits. Only public data may go in here (callers pass `keep`), never the
// signed-in user's own account data.
const PREFIX = 'devdeck:cache:';
const MAX_ENTRIES = 30;
const mem = new Map<string, unknown>();

function read<T>(key: string): T | undefined {
  if (mem.has(key)) return mem.get(key) as T;
  try {
    const raw = localStorage.getItem(PREFIX + key);
    if (!raw) return undefined;
    const value = JSON.parse(raw).d as T;
    mem.set(key, value);
    return value;
  } catch { return undefined; }
}

function write(key: string, value: unknown) {
  mem.set(key, value);
  try {
    localStorage.setItem(PREFIX + key, JSON.stringify({ t: Date.now(), d: value }));
    // Drop the oldest entries so this never grows past a few dozen pages.
    const ours: { k: string; t: number }[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k?.startsWith(PREFIX)) ours.push({ k, t: JSON.parse(localStorage.getItem(k) || '{}').t ?? 0 });
    }
    ours.sort((a, b) => a.t - b.t).slice(0, Math.max(0, ours.length - MAX_ENTRIES)).forEach((e) => localStorage.removeItem(e.k));
  } catch { /* storage full, blocked or private mode: the memory copy still works */ }
}

function drop(key: string) {
  mem.delete(key);
  try { localStorage.removeItem(PREFIX + key); } catch { /* ignore */ }
}

interface State<T> { key: string; data: T | undefined; error: string }

/**
 * Returns the last answer for `key` at once (if there is one) and refreshes it in the background.
 * `keep(data)` decides whether an answer may be stored; `delay` waits before fetching (e.g. while typing).
 * A 404 forgets the stored copy, so a profile that was made private or deleted disappears.
 */
export function useCached<T>(key: string, fetcher: () => Promise<T>, opts: { keep?: (d: T) => boolean; delay?: number } = {}) {
  const [state, setState] = useState<State<T>>(() => ({ key, data: read<T>(key), error: '' }));
  let current = state;
  if (state.key !== key) { // a new page: start from its stored copy, without a render of the old one
    current = { key, data: read<T>(key), error: '' };
    setState(current);
  }

  const fetchRef = useRef(fetcher); fetchRef.current = fetcher;
  const keepRef = useRef(opts.keep); keepRef.current = opts.keep;

  useEffect(() => {
    let live = true;
    const t = setTimeout(() => {
      fetchRef.current().then((d) => {
        if (!live) return;
        if (keepRef.current?.(d) ?? true) write(key, d); else drop(key);
        // Same content as what is on screen: keep the old object, so nothing re-renders or re-animates.
        setState((s) => (s.key !== key ? s : {
          key, error: '', data: s.data !== undefined && JSON.stringify(s.data) === JSON.stringify(d) ? s.data : d,
        }));
      }).catch((e) => {
        if (!live) return;
        const gone = e?.status === 404;
        if (gone) drop(key);
        setState((s) => (s.key !== key ? s : { key, data: gone ? undefined : s.data, error: e?.message || 'Request failed' }));
      });
    }, opts.delay ?? 0);
    return () => { live = false; clearTimeout(t); };
  }, [key, opts.delay]);

  // While stored data is on screen, a failed refresh (e.g. offline) is not worth an error message.
  return { data: current.data, error: current.data === undefined ? current.error : '' };
}
