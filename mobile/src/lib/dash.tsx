import { createContext, ReactNode, useCallback, useContext, useEffect, useState } from 'react';
import { api, ProfileInput, User } from './api';

const empty: ProfileInput = { username: '', headline: '', bio: '', githubUsername: '', leetcodeUsername: '', codeforcesHandle: '' };

// State shared by every dashboard tab, same as DashCtx in frontend/src/pages/dash/context.ts.
export interface DashCtx {
  user: User;
  form: ProfileInput;
  set: (k: keyof ProfileInput) => (v: string) => void;
  name: string;
  setName: (v: string) => void;
  hasProfile: boolean;
  loaded: boolean;
  busy: boolean;
  save: () => void;
  sync: () => void;
  msg: string;
  setMsg: (m: string) => void;
}

const Ctx = createContext<DashCtx | null>(null);

export function DashProvider({ user, onUserChange, children }: { user: User; onUserChange: (u: User) => void; children: ReactNode }) {
  const [form, setForm] = useState<ProfileInput>(empty);
  const [name, setName] = useState(user.name);
  const [hasProfile, setHasProfile] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const set = useCallback((k: keyof ProfileInput) => (v: string) => setForm((f) => ({ ...f, [k]: v })), []);

  useEffect(() => {
    api.getProfile().then(({ profile }) => {
      if (!profile) return;
      setHasProfile(true);
      setForm({
        username: profile.username, headline: profile.headline ?? '', bio: profile.bio ?? '',
        githubUsername: profile.github_username ?? '', leetcodeUsername: profile.leetcode_username ?? '',
        codeforcesHandle: profile.codeforces_handle ?? '',
      });
    }).catch((e) => setMsg(e.message)).finally(() => setLoaded(true));
  }, []);

  const save = async () => {
    setBusy(true); setMsg('');
    try {
      // The name is saved first and on its own, so it sticks even if the profile part is rejected.
      if (name.trim() !== user.name) onUserChange((await api.updateAccount(name)).user);
      await api.saveProfile(form); setHasProfile(true); setMsg('Saved.');
    } catch (err: any) { setMsg(err.message); }
    finally { setBusy(false); }
  };
  const sync = async () => {
    setBusy(true); setMsg('');
    try {
      const { results } = await api.sync();
      setMsg(results.map((r) => `${r.platform}: ${r.ok ? 'synced' : r.error}`).join('  /  ') || 'Nothing to sync');
    } catch (err: any) { setMsg(err.message); }
    finally { setBusy(false); }
  };

  return (
    <Ctx.Provider value={{ user, form, set, name, setName, hasProfile, loaded, busy, save, sync, msg, setMsg }}>
      {children}
    </Ctx.Provider>
  );
}

export function useDash() {
  const c = useContext(Ctx);
  if (!c) throw new Error('useDash outside DashProvider');
  return c;
}
