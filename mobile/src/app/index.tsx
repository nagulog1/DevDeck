import { StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useAuth } from '../lib/auth';
import { colors, fonts } from '../theme';
import Nav from '../components/Nav';
import { LogoMark } from '../components/Logo';
import { Barcode, Perforation, StatRow } from '../components/CardView';
import { Actions, Avatar, Body, Btn, Display, Label, Mono, Screen } from '../components/ui';

// Same copy as frontend/src/pages/Landing.tsx. Every feature listed here exists in the app.
const FEATURES = [
  { n: '01', title: 'Live coding stats', text: 'Link GitHub, LeetCode and Codeforces. Repos, stars, problems solved and your rating show up on your card from public profiles.' },
  { n: '02', title: 'Portfolio from your resume', text: 'Upload a resume PDF. Skills, experience, education and projects are filled in for you, copied as written, never made up.' },
  { n: '03', title: 'Projects from your READMEs', text: 'Link a GitHub repo and its key features are pulled from the README. Edit them by hand whenever you like.' },
  { n: '04', title: 'Contribution heatmap and badges', text: 'Your GitHub contribution calendar, LeetCode contest rating and badges sit right under your card.' },
  { n: '05', title: 'Share it anywhere', text: 'One link for your card, one for your portfolio. Save the card as an image, or share a link with a preview image.' },
  { n: '06', title: 'Make it yours', text: 'Add a profile photo and banner, choose the name shown on your card, and let visitors download your resume.' },
  { n: '07', title: 'Get discovered', text: 'Public cards are listed in Explore, a searchable directory of developers by name, username or headline.' },
  { n: '08', title: 'Always up to date', text: 'Stats sync again in the background every hour, or right away when you press Sync now.' },
];

const STEPS = [
  { title: 'Sign in with Google', text: 'We only read your name, email and photo.' },
  { title: 'Add your resume and accounts', text: 'Upload a PDF, then link GitHub, LeetCode and Codeforces.' },
  { title: 'Share your link', text: 'Send devdeck.app/you to recruiters, or post it with its preview image.' },
];

function SampleCard() {
  return (
    <View style={st.sampleWrap} accessibilityLabel="Example devdeck card">
      <View style={st.sampleShadow} />
      <View style={st.sample}>
        <View style={{ padding: 22, gap: 22 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Label ink>Devdeck pass</Label><Label>@samrivera</Label></View>
          <View style={{ gap: 10 }}>
            <Display size={44}>Sam Rivera</Display>
            <Mono>Full stack developer · TypeScript, Go</Mono>
          </View>
          <StatRow numberSize={30} cols={[
            { n: 42, label: 'GitHub repos', sub: '318 stars' },
            { n: 512, label: 'LeetCode solved', sub: '260 medium' },
            { n: 1874, label: 'CF rating', sub: 'expert' },
          ]} />
        </View>
        <Perforation />
        <View style={{ padding: 22, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 16 }}>
          <Avatar name="Sam Rivera" size={56} />
          <Barcode height={44} bars={[3, 1, 2, 5, 1, 3, 2, 1, 4, 2, 1, 1, 3, 5, 2, 1, 3]} />
        </View>
      </View>
    </View>
  );
}

export default function Landing() {
  const { user } = useAuth();
  const start = () => router.push(user ? '/dashboard' : '/login');
  return (
    <Screen header={<Nav right={<Btn small kind="dark" title={user ? 'Dashboard' : 'Sign in'} onPress={start} />} />}>
      <View style={{ gap: 24, paddingTop: 8 }}>
        <Label>Developer portfolio card</Label>
        <Display size={52} accessibilityRole="header">One card for everything you have shipped.</Display>
        <Body muted style={{ fontSize: 19, lineHeight: 28 }}>
          DevDeck turns your GitHub, LeetCode and Codeforces stats, your resume and your projects into one card and one portfolio page you can share with a single link.
        </Body>
        <Actions>
          <Btn kind="dark" title={user ? 'Go to dashboard' : 'Make your card'} onPress={start} />
          <Btn title="Explore developers" onPress={() => router.push('/explore')} />
        </Actions>
      </View>

      <SampleCard />
      <Label>Example card. Yours fills in from your own accounts.</Label>

      <View style={{ gap: 16, marginTop: 40 }}>
        <Label>Features</Label>
        <Display size={40} accessibilityRole="header">Built from the work you already did.</Display>
      </View>
      <View style={{ borderTopWidth: 1.5, borderTopColor: colors.ink, marginTop: -8 }}>
        {FEATURES.map((f) => (
          <View key={f.n} style={st.feature}>
            <Text style={[st.mono, { color: colors.accentText }]}>{f.n}</Text>
            <Display size={24} style={{ letterSpacing: -0.5 }}>{f.title}</Display>
            <Body muted>{f.text}</Body>
          </View>
        ))}
      </View>

      <View style={{ gap: 16, marginTop: 40 }}>
        <Label>How it works</Label>
        <Display size={40} accessibilityRole="header">Ready in three steps.</Display>
      </View>
      <View style={{ gap: 16 }}>
        {STEPS.map((s, i) => (
          <View key={s.title} style={st.step}>
            <Display size={56} style={{ color: colors.accent }}>{i + 1}</Display>
            <View style={{ flex: 1, gap: 8 }}>
              <Display size={22} style={{ letterSpacing: -0.4 }}>{s.title}</Display>
              <Body muted>{s.text}</Body>
            </View>
          </View>
        ))}
      </View>

      <View style={st.cta}>
        <LogoMark size={48} ink={colors.paper} ticket={colors.ink} />
        <Display size={40} style={{ color: colors.paper }}>Your stats, one link.</Display>
        <Text style={{ color: colors.panelText, fontFamily: fonts.body, fontSize: 17, lineHeight: 25 }}>We read public stats only, and just your name, email and photo from Google.</Text>
        <Btn kind="light" title={user ? 'Go to dashboard' : 'Continue with Google'} onPress={start} />
      </View>
      <Label>Built for developers who ship</Label>
    </Screen>
  );
}

const st = StyleSheet.create({
  sampleWrap: { marginTop: 8, marginRight: 8, marginBottom: 8, transform: [{ rotate: '-2deg' }] },
  sampleShadow: { position: 'absolute', top: 8, left: 8, right: -8, bottom: -8, backgroundColor: colors.accent, borderRadius: 28 },
  sample: { backgroundColor: colors.ticket, borderWidth: 1.5, borderColor: colors.ink, borderRadius: 28, overflow: 'hidden' },
  feature: { paddingTop: 24, paddingBottom: 28, borderBottomWidth: 1, borderBottomColor: colors.line, gap: 10 },
  mono: { fontFamily: fonts.mono, fontSize: 13 },
  step: { flexDirection: 'row', gap: 18, padding: 24, backgroundColor: colors.ticket, borderWidth: 1.5, borderColor: colors.ink, borderRadius: 28 },
  cta: { marginTop: 32, padding: 28, paddingVertical: 40, backgroundColor: colors.ink, borderRadius: 28, gap: 22, alignItems: 'flex-start' },
});
