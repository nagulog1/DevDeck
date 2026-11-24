import { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { api } from '../../lib/api';
import { useDash } from '../../lib/dash';
import DashScreen from '../../components/DashScreen';
import { Body, Display, Mono, s } from '../../components/ui';

// A short setup checklist that links to each dashboard tab (same as OverviewPage on the web).
export default function Overview() {
  const { user, form, hasProfile } = useDash();
  const [hasResume, setHasResume] = useState<boolean | null>(null);

  useEffect(() => {
    if (!hasProfile) { setHasResume(false); return; }
    api.getResume().then((r) => setHasResume(!!r.resume)).catch(() => setHasResume(false));
  }, [hasProfile]);

  const linked = !!(form.githubUsername || form.leetcodeUsername || form.codeforcesHandle);
  const steps = [
    { to: 'account', done: hasProfile, title: 'Set up your account', text: 'Name, photo, username, headline and bio.' },
    { to: 'resume', done: !!hasResume, title: 'Upload your resume', text: 'Your portfolio is filled in from it automatically.' },
    { to: 'connections', done: linked, title: 'Link your coding accounts', text: 'GitHub, LeetCode and Codeforces stats on your card.' },
    { to: 'projects', done: null, title: 'Add a project (optional)', text: 'Link a GitHub repo to show its key features.' },
  ] as const;

  return (
    <DashScreen title="Overview">
      <View style={{ gap: 8 }}>
        <Display size={36}>Hi {user.name.split(' ')[0]}</Display>
        <Body muted>Finish these steps to build your portfolio.</Body>
      </View>
      <View>
        {steps.map((st) => (
          <Pressable key={st.to} accessibilityRole="link" onPress={() => router.navigate(`/dashboard/${st.to}`)} style={({ pressed }) => [s.item, { flexWrap: 'nowrap' }, pressed && { opacity: 0.6 }]}>
            <View style={{ flex: 1, gap: 4 }}>
              <Display size={22} style={{ letterSpacing: -0.4 }}>{st.title}</Display>
              <Body muted>{st.text}</Body>
            </View>
            <Mono muted>{st.done === null ? '' : st.done ? 'Done' : 'To do'}</Mono>
          </Pressable>
        ))}
      </View>
    </DashScreen>
  );
}
