import { useEffect } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { useAuth } from '../lib/auth';
import { Loading, Screen } from '../components/ui';

// Where the backend sends the browser after Google sign-in: devdeck://auth?token=...
// Usually openAuthSessionAsync catches that URL first; this screen covers Android opening it as a deep link.
export default function AuthRedirect() {
  const { token, error } = useLocalSearchParams<{ token?: string; error?: string }>();
  const { acceptToken } = useAuth();

  useEffect(() => {
    if (token && !error) acceptToken(token).then(() => router.replace('/dashboard'));
    else router.replace('/login');
  }, [token, error, acceptToken]);

  return <Screen><Loading text="Signing you in" /></Screen>;
}
