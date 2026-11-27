import { Redirect } from 'expo-router';
import { Tabs } from 'expo-router/tabs';
import { useAuth } from '../../lib/auth';
import { DashProvider } from '../../lib/dash';
import { Dot, Loading, Screen } from '../../components/ui';
import { colors, fonts } from '../../theme';

// The web's sidebar becomes a bottom tab bar; the orange dot marks the open tab, like the sidebar does.
export default function DashboardLayout() {
  const { user, setUser } = useAuth();
  if (user === undefined) return <Screen><Loading /></Screen>;
  if (!user) return <Redirect href="/login" />;

  return (
    <DashProvider user={user} onUserChange={setUser}>
      <Tabs
        screenOptions={{
          headerShown: false,
          sceneStyle: { backgroundColor: colors.paper },
          tabBarActiveTintColor: colors.ink,
          tabBarInactiveTintColor: colors.grey,
          tabBarStyle: { backgroundColor: colors.paper, borderTopColor: colors.line, height: 64, paddingTop: 6 },
          tabBarLabelStyle: { fontFamily: fonts.monoMedium, fontSize: 10, letterSpacing: 0.8, textTransform: 'uppercase' },
          tabBarIcon: ({ focused }) => <Dot on={focused} />,
        }}
      >
        <Tabs.Screen name="index" options={{ title: 'Overview' }} />
        <Tabs.Screen name="account" options={{ title: 'Account' }} />
        <Tabs.Screen name="resume" options={{ title: 'Resume' }} />
        <Tabs.Screen name="connections" options={{ title: 'Linked' }} />
        <Tabs.Screen name="projects" options={{ title: 'Projects' }} />
      </Tabs>
    </DashProvider>
  );
}
