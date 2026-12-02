import { Platform } from 'react-native';
import * as Crypto from 'expo-crypto';
import * as SecureStore from 'expo-secure-store';

// The sign-in this app started and is waiting for (see lib/auth.tsx). A redirect back to the app is
// only accepted if its `state` matches this, so a link from anyone else can't sign the app in.
export interface PendingSignIn { state: string; verifier: string; redirectUri: string; startedAt: number }

const KEY = 'devdeck.pendingSignIn';
const MAX_AGE_MS = 10 * 60 * 1000;

const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
function base64url(bytes: Uint8Array): string {
  let out = '';
  for (let i = 0; i < bytes.length; i += 3) {
    const n = (bytes[i] << 16) | ((bytes[i + 1] ?? 0) << 8) | (bytes[i + 2] ?? 0);
    out += B64[(n >> 18) & 63] + B64[(n >> 12) & 63];
    if (i + 1 < bytes.length) out += B64[(n >> 6) & 63];
    if (i + 2 < bytes.length) out += B64[n & 63];
  }
  return out;
}

export const randomToken = () => base64url(Crypto.getRandomBytes(32));

// PKCE S256: base64url(sha256(verifier)).
export async function challengeFor(verifier: string): Promise<string> {
  const b64 = await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, verifier, { encoding: Crypto.CryptoEncoding.BASE64 });
  return b64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

// Kept in secure storage (not only memory) so it survives Android closing the app while the browser is open.
async function write(value: string | null) {
  if (Platform.OS === 'web') {
    try { value ? globalThis.sessionStorage?.setItem(KEY, value) : globalThis.sessionStorage?.removeItem(KEY); } catch { /* storage blocked */ }
    return;
  }
  if (value) await SecureStore.setItemAsync(KEY, value);
  else await SecureStore.deleteItemAsync(KEY);
}

async function read(): Promise<string | null> {
  if (Platform.OS === 'web') {
    try { return globalThis.sessionStorage?.getItem(KEY) ?? null; } catch { return null; }
  }
  return SecureStore.getItemAsync(KEY);
}

export const savePending = (p: PendingSignIn) => write(JSON.stringify(p));

// Returns the pending sign-in if `state` matches it, and forgets it: each one is used once.
// A link with some other state is ignored and leaves a real sign-in in progress alone.
export async function takePending(state: string | undefined): Promise<PendingSignIn | null> {
  const raw = await read();
  if (!raw || !state) return null;
  let p: PendingSignIn;
  try { p = JSON.parse(raw); } catch { await write(null); return null; }
  if (p.state !== state) return null;
  await write(null);
  return Date.now() - p.startedAt > MAX_AGE_MS ? null : p;
}

export const clearPending = () => write(null);
