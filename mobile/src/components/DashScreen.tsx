import { ReactNode, useCallback } from 'react';
import { KeyboardAvoidingView, Platform, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { useDash } from '../lib/dash';
import Nav from './Nav';
import { Actions, Btn, Display, Label, Notice, Screen } from './ui';

// Header of every dashboard tab, like the web's .dash-head: "Dashboard" label, big title,
// card / portfolio buttons, then the status message.
export default function DashScreen({ title, children }: { title: string; children: ReactNode }) {
  const { hasProfile, form, msg, setMsg } = useDash();
  // A message belongs to the tab it was shown on.
  useFocusEffect(useCallback(() => () => setMsg(''), [setMsg]));

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Screen header={<Nav right={<Btn small title="Explore" onPress={() => router.push('/explore')} />} />}>
        <View style={{ gap: 6 }}>
          <Label>Dashboard</Label>
          <Display size={52} accessibilityRole="header">{title}</Display>
        </View>
        {hasProfile && (
          <Actions>
            <Btn small title="View card" onPress={() => router.push(`/u/${form.username}`)} />
            <Btn small kind="dark" title="View portfolio" onPress={() => router.push(`/p/${form.username}`)} />
          </Actions>
        )}
        <Notice>{msg}</Notice>
        {children}
      </Screen>
    </KeyboardAvoidingView>
  );
}
