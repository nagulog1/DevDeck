import { useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { api, CardData } from '../../lib/api';
import { imageUrl, resumeUrl } from '../../lib/config';
import { colors, fonts } from '../../theme';
import Nav from '../../components/Nav';
import PortfolioView from '../../components/PortfolioView';
import { Avatar, Body, Btn, Display, Label, Loading, Screen } from '../../components/ui';

// A person's portfolio page, built from their resume and profile (PortfolioPage on the web).
export default function PortfolioPage() {
  const { username = '' } = useLocalSearchParams<{ username: string }>();
  const [data, setData] = useState<CardData | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    setData(null); setError('');
    api.card(username).then(setData).catch((e) => setError(e.message));
  }, [username]);

  const p = data?.profile;
  const links = p ? [
    p.github_username && { label: 'GitHub', href: `https://github.com/${encodeURIComponent(p.github_username)}` },
    p.leetcode_username && { label: 'LeetCode', href: `https://leetcode.com/u/${encodeURIComponent(p.leetcode_username)}` },
    p.codeforces_handle && { label: 'Codeforces', href: `https://codeforces.com/profile/${encodeURIComponent(p.codeforces_handle)}` },
    data?.hasResume && { label: 'Resume', href: resumeUrl(username) },
  ].filter(Boolean) as { label: string; href: string }[] : [];
  const empty = !data?.portfolio?.items.length && !data?.portfolio?.skills.length && !data?.projects.length && !p?.bio && !data?.portfolio?.status;

  return (
    <Screen header={<Nav back right={<Btn small title="View card" onPress={() => router.push(`/u/${username}`)} />} />} contentStyle={{ gap: 0, paddingTop: 40 }}>
      {error ? <Label>{error}</Label> : null}
      {!data && !error && <Loading />}
      {data && p && (
        <>
          <View style={{ gap: 20 }}>
            <Avatar name={p.name} uri={data.hasAvatar ? imageUrl(username, 'avatar', data.avatarVersion) : null} size={88} letters={1} />
            <View style={{ gap: 12 }}>
              <Display size={52} accessibilityRole="header">{p.name}</Display>
              {p.headline ? <Body muted style={{ fontSize: 19, lineHeight: 26 }}>{p.headline}</Body> : null}
            </View>
          </View>
          {links.length > 0 && (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 28 }}>
              {links.map((l) => (
                <Pressable key={l.label} accessibilityRole="link" onPress={() => WebBrowser.openBrowserAsync(l.href)}
                  style={({ pressed }) => ({ paddingVertical: 10, paddingHorizontal: 18, borderWidth: 1.5, borderColor: colors.ink, borderRadius: 999, backgroundColor: pressed ? colors.ink : 'transparent' })}>
                  {({ pressed }) => <Text style={{ fontFamily: fonts.monoMedium, fontSize: 11, letterSpacing: 1.1, textTransform: 'uppercase', color: pressed ? colors.paper : colors.ink }}>{l.label}</Text>}
                </Pressable>
              ))}
            </View>
          )}
          {data.portfolio && <PortfolioView portfolio={data.portfolio} bio={p.bio} projects={data.projects} />}
          {empty && <Body muted style={{ marginTop: 40 }}>This portfolio is still empty.</Body>}
          <View style={{ marginTop: 80, paddingTop: 24, borderTopWidth: 1, borderTopColor: colors.line }}>
            <Label>Made with devdeck</Label>
          </View>
        </>
      )}
    </Screen>
  );
}
