import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';

// The session token from sign-in. Kept in the Keychain / Keystore on phones, localStorage on web.
const KEY = 'devdeck.session';

export async function getToken(): Promise<string | null> {
  if (Platform.OS === 'web') {
    try { return globalThis.localStorage?.getItem(KEY) ?? null; } catch { return null; }
  }
  return SecureStore.getItemAsync(KEY);
}

export async function setToken(token: string | null): Promise<void> {
  if (Platform.OS === 'web') {
    try { token ? globalThis.localStorage?.setItem(KEY, token) : globalThis.localStorage?.removeItem(KEY); } catch { /* storage blocked */ }
    return;
  }
  if (token) await SecureStore.setItemAsync(KEY, token);
  else await SecureStore.deleteItemAsync(KEY);
}
