import { createContext, ReactNode, useCallback, useContext, useEffect, useState } from 'react';
import { Platform } from 'react-native';
import * as Linking from 'expo-linking';
import * as WebBrowser from 'expo-web-browser';
import { api, User } from './api';
import { API_URL } from './config';
import { getToken, setToken } from './token';

WebBrowser.maybeCompleteAuthSession();

interface AuthCtx {
  user: User | null | undefined; // undefined while loading
  setUser: (u: User | null) => void;
  signIn: () => Promise<string | null>; // returns an error message, or null
  signOut: () => Promise<void>;
  acceptToken: (token: string) => Promise<void>;
}

const Ctx = createContext<AuthCtx | null>(null);

// Google sign-in goes through the existing backend: the system browser opens /api/auth/google with
// ?app=<this app's redirect>, and the backend sends the browser back here with ?token=<session token>.
export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null | undefined>(undefined);

  const refresh = useCallback(async () => {
    if (!(await getToken())) return setUser(null);
    try { setUser((await api.me()).user); } catch { setUser(null); }
  }, []);

  useEffect(() => { refresh(); }, [refresh]);

  const acceptToken = useCallback(async (token: string) => {
    await setToken(token);
    await refresh();
  }, [refresh]);

  const signIn = useCallback(async () => {
    const redirect = Linking.createURL('auth');
    const url = `${API_URL}/api/auth/google?app=${encodeURIComponent(redirect)}`;
    try {
      const result = await WebBrowser.openAuthSessionAsync(url, redirect);
      if (result.type !== 'success') return result.type === 'cancel' || result.type === 'dismiss' ? null : 'Sign-in did not finish.';
      const { queryParams } = Linking.parse(result.url);
      if (queryParams?.error) return 'Google sign-in failed. Please try again.';
      const token = typeof queryParams?.token === 'string' ? queryParams.token : null;
      if (!token) return 'Sign-in did not return a session.';
      await acceptToken(token);
      return null;
    } catch (e: any) {
      return e?.message ?? (Platform.OS === 'web' ? 'Pop-up was blocked.' : 'Could not open the browser.');
    }
  }, [acceptToken]);

  const signOut = useCallback(async () => {
    try { await api.logout(); } catch { /* the token is dropped either way */ }
    await setToken(null);
    setUser(null);
  }, []);

  return <Ctx.Provider value={{ user, setUser, signIn, signOut, acceptToken }}>{children}</Ctx.Provider>;
}

export function useAuth() {
  const c = useContext(Ctx);
  if (!c) throw new Error('useAuth outside AuthProvider');
  return c;
}
