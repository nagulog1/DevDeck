import { useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../lib/auth';
import { colors, fonts } from '../theme';
import Logo from '../components/Logo';
import { Btn, Display, Label } from '../components/ui';

// Same two halves as the web login: the brand on paper, the sign-in panel in ink.
export default function Login() {
  const { user, signIn } = useAuth();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => { if (user) router.replace('/dashboard'); }, [user]);

  const go = async () => {
    setBusy(true); setError('');
    const err = await signIn();
    setBusy(false);
    if (err) setError(err);
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.paper }}>
      <SafeAreaView edges={['top']} style={{ flex: 1, paddingHorizontal: 24, paddingTop: 20, paddingBottom: 32, justifyContent: 'space-between', gap: 32 }}>
        <Logo />
        <Display size={44} accessibilityRole="header">One card for everything you have shipped.</Display>
        <Label>Your stats, one link</Label>
      </SafeAreaView>
      <SafeAreaView edges={['bottom']} style={{ backgroundColor: colors.ink, paddingHorizontal: 24, paddingTop: 32, paddingBottom: 24, gap: 20 }}>
        <Label>Sign in</Label>
        <Display size={40} style={{ color: colors.paper }}>Welcome back.</Display>
        <Text style={{ color: colors.panelText, fontFamily: fonts.body, fontSize: 16, lineHeight: 24 }}>
          We only read your name, email and photo. Your stats come from public profiles.
        </Text>
        {error ? <Text style={{ color: colors.accent, fontFamily: fonts.mono, fontSize: 13 }} accessibilityLiveRegion="polite">{error}</Text> : null}
        <Btn kind="light" title="Continue with Google" busy={busy} onPress={go} />
        <Btn kind="ghostLight" title="Not now" onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} />
      </SafeAreaView>
    </View>
  );
}
