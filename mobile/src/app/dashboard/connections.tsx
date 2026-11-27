import { View } from 'react-native';
import { useDash } from '../../lib/dash';
import DashScreen from '../../components/DashScreen';
import { Actions, Body, Btn, Field } from '../../components/ui';

export default function Connections() {
  const { form, set, hasProfile, busy, save, sync } = useDash();
  return (
    <DashScreen title="Linked accounts">
      <View style={{ gap: 24 }}>
        <Body muted>We read public stats only. After saving, tap Sync now to fetch them. They also sync every hour.</Body>
        <Field label="GitHub" value={form.githubUsername} onChange={set('githubUsername')} placeholder="username" />
        <Field label="LeetCode" value={form.leetcodeUsername} onChange={set('leetcodeUsername')} placeholder="username" />
        <Field label="Codeforces" value={form.codeforcesHandle} onChange={set('codeforcesHandle')} placeholder="handle" />
        <Actions>
          <Btn kind="dark" title="Save changes" busy={busy} onPress={save} />
          <Btn title="Sync now" onPress={sync} disabled={busy || !hasProfile} />
        </Actions>
      </View>
    </DashScreen>
  );
}
