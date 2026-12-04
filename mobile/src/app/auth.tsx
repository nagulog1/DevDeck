import { useEffect } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { useAuth } from '../lib/auth';
import { Loading, Screen } from '../components/ui';

// Where the backend sends the browser after Google sign-in: devdeck://auth?code=...&state=...
// Usually openAuthSessionAsync catches that URL first; this screen covers Android opening it as a deep link.
// It only signs in if the state matches a sign-in this app started (lib/pkce.ts), so a link someone
// else crafted does nothing.
export default function AuthRedirect() {
  const { code, state, error } = useLocalSearchParams<{ code?: string; state?: string; error?: string }>();
  const { completeSignIn } = useAuth();

  useEffect(() => {
    completeSignIn({ code, state, error }).then((err) => router.replace(err ? '/login' : '/dashboard'));
  }, [code, state, error, completeSignIn]);

  return <Screen><Loading text="Signing you in" /></Screen>;
}
