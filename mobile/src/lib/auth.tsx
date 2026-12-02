import { createContext, ReactNode, useCallback, useContext, useEffect, useState } from 'react';
import { Platform } from 'react-native';
import * as Linking from 'expo-linking';
import * as WebBrowser from 'expo-web-browser';
import { api, User } from './api';
import { API_URL } from './config';
import { getToken, setToken } from './token';
import { challengeFor, clearPending, randomToken, savePending, takePending } from './pkce';

WebBrowser.maybeCompleteAuthSession();

export interface RedirectParams { code?: string; state?: string; error?: string }

interface AuthCtx {
  user: User | null | undefined; // undefined while loading
  setUser: (u: User | null) => void;
  signIn: () => Promise<string | null>; // returns an error message, or null
  signOut: () => Promise<void>;
  // Finishes a sign-in from the redirect back to the app. Returns an error message, or null.
  completeSignIn: (params: RedirectParams) => Promise<string | null>;
}

const Ctx = createContext<AuthCtx | null>(null);

// The redirect can reach the app twice on Android (the browser session result and the deep link route).
// Both get the same answer instead of the second one failing.
let inflight: { state: string; result: Promise<string | null> } | null = null;

// Google sign-in, OAuth for native apps with PKCE (backend/src/middleware/mobileAuth.ts has the server side):
// 1. Make a random state and PKCE verifier, and remember them.
// 2. Open /api/auth/google/mobile in the system browser. After Google the browser comes back to
//    devdeck://auth?code=..&state=.. (a one-time code, never a session token).
// 3. Accept it only if the state is the one we made, then trade code + verifier for a session token over HTTPS.
export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null | undefined>(undefined);

  const refresh = useCallback(async () => {
    if (!(await getToken())) return setUser(null);
    try { setUser((await api.me()).user); } catch { setUser(null); }
  }, []);

  useEffect(() => { refresh(); }, [refresh]);

  const exchange = useCallback(async ({ code, state, error }: RedirectParams): Promise<string | null> => {
    const pending = await takePending(state);
    if (!pending) return 'This sign-in link was not started by the app. Please try again.';
    if (error) return error === 'access_denied' ? 'Google sign-in was cancelled or failed. Please try again.' : 'Sign-in failed. Please try again.';
    if (!code) return 'Sign-in did not return a code.';
    try {
      const { token } = await api.exchangeCode(code, pending.verifier, pending.redirectUri);
      await setToken(token);
      await refresh();
      return null;
    } catch (e: any) {
      return e?.status === 400 ? 'Sign-in expired. Please try again.' : (e?.message ?? 'Sign-in failed.');
    }
  }, [refresh]);

  const completeSignIn = useCallback((params: RedirectParams) => {
    if (inflight && inflight.state === params.state) return inflight.result;
    const result = exchange(params);
    if (params.state) inflight = { state: params.state, result };
    return result;
  }, [exchange]);

  const signIn = useCallback(async () => {
    const redirectUri = Linking.createURL('auth');
    const state = randomToken();
    const verifier = randomToken();
    try {
      await savePending({ state, verifier, redirectUri, startedAt: Date.now() });
      const params = new URLSearchParams({
        redirect_uri: redirectUri, state, code_challenge: await challengeFor(verifier), code_challenge_method: 'S256',
      });
      const result = await WebBrowser.openAuthSessionAsync(`${API_URL}/api/auth/google/mobile?${params}`, redirectUri);
      if (result.type !== 'success') {
        // On Android the deep link route may already be finishing this sign-in; leave it alone then.
        if (inflight?.state === state) return inflight.result;
        await clearPending();
        return result.type === 'cancel' || result.type === 'dismiss' ? null : 'Sign-in did not finish.';
      }
      const { queryParams } = Linking.parse(result.url);
      const str = (v: unknown) => (typeof v === 'string' ? v : undefined);
      return await completeSignIn({ code: str(queryParams?.code), state: str(queryParams?.state), error: str(queryParams?.error) });
    } catch (e: any) {
      return e?.message ?? (Platform.OS === 'web' ? 'Pop-up was blocked.' : 'Could not open the browser.');
    }
  }, [completeSignIn]);

  const signOut = useCallback(async () => {
    try { await api.logout(); } catch { /* the token is dropped either way */ }
    await setToken(null);
    setUser(null);
  }, []);

  return <Ctx.Provider value={{ user, setUser, signIn, signOut, completeSignIn }}>{children}</Ctx.Provider>;
}

export function useAuth() {
  const c = useContext(Ctx);
  if (!c) throw new Error('useAuth outside AuthProvider');
  return c;
}
