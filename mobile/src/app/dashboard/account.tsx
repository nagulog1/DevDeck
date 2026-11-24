import { View } from 'react-native';
import { router } from 'expo-router';
import { useAuth } from '../../lib/auth';
import { useDash } from '../../lib/dash';
import DashScreen from '../../components/DashScreen';
import ProfileMedia from '../../components/ProfileMedia';
import { Actions, Avatar, Body, Btn, Display, Field, Hairline, Label, Mono } from '../../components/ui';

export default function Account() {
  const { user, form, set, name, setName, hasProfile, busy, save, setMsg } = useDash();
  const { signOut } = useAuth();
  const logout = async () => { await signOut(); router.replace('/'); };

  return (
    <DashScreen title="Account">
      <View style={{ gap: 24 }}>
        <View style={{ gap: 8 }}>
          <Display size={34}>Your details</Display>
          <Body muted>Your name, photos and the details shown on your card and portfolio.</Body>
        </View>
        <Field label="Name" value={name} onChange={setName} placeholder="Your full name" autoCapitalize="words" />
        <ProfileMedia enabled={hasProfile} username={form.username} onMessage={setMsg} />
        <Field label="Username (lowercase letters, numbers, - and _)" value={form.username} onChange={set('username')} placeholder="your-handle" />
        <Field label="Headline" value={form.headline} onChange={set('headline')} placeholder="Full-stack developer" autoCapitalize="sentences" />
        <Field label="Bio" value={form.bio} onChange={set('bio')} placeholder="One or two sentences" multiline autoCapitalize="sentences" />
        <Actions><Btn kind="dark" title="Save changes" busy={busy} onPress={save} /></Actions>
      </View>
      <Hairline />
      {/* The web shows this in the sidebar's user block. */}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <Avatar name={user.name} size={40} letters={1} />
        <View style={{ flex: 1 }}>
          <Body>{user.name}</Body>
          <Mono muted>{user.email}</Mono>
        </View>
        <Btn small title="Log out" onPress={logout} />
      </View>
      <Label>Signed in with Google</Label>
    </DashScreen>
  );
}
