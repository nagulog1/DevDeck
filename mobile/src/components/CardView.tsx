import type { ComponentRef } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import Svg, { Line } from 'react-native-svg';
import type { CardData } from '../lib/api';
import { imageUrl } from '../lib/config';
import { colors, fonts } from '../theme';
import { Avatar, Display, Label, Mono } from './ui';

const BARS = [3, 1, 2, 5, 1, 3, 2, 1, 4, 2, 1, 1, 3, 5, 2, 1, 3, 2, 4, 1, 2, 3, 1, 5, 2, 1, 3, 2, 1, 4];

function statOf(data: CardData, p: string) { return data.stats.find((s) => s.platform === p)?.data; }

export function Barcode({ bars = BARS, height = 64 }: { bars?: number[]; height?: number }) {
  return (
    <View style={{ flexDirection: 'row', gap: 3, height }}>
      {bars.map((w, i) => <View key={i} style={{ width: w, height: '100%', backgroundColor: colors.ink }} />)}
    </View>
  );
}

// The ticket's tear line. Dashed borders on one side render unreliably on iOS, so it is drawn.
export function Perforation() {
  return (
    <Svg height={2} width="100%">
      <Line x1="0" y1="1" x2="100%" y2="1" stroke={colors.line} strokeWidth={1.5} strokeDasharray="5 4" />
    </Svg>
  );
}

export interface StatCol { n: number | string; label: string; sub: string }

// Three columns fit a phone if long numbers (a 4-digit rating) step the type down a little.
export function StatRow({ cols, numberSize = 40 }: { cols: StatCol[]; numberSize?: number }) {
  const longest = Math.max(...cols.map((c) => String(c.n).length));
  const size = longest >= 4 ? Math.round(numberSize * 0.8) : numberSize;
  return (
    <View style={st.stats}>
      {cols.map((c, i) => (
        <View key={c.label} style={[st.stat, i === 0 && { paddingLeft: 0, borderLeftWidth: 0 }]}>
          <Display size={size} numberOfLines={1}>{String(c.n)}</Display>
          <Label style={st.statLabel}>{c.label}</Label>
          <Mono muted style={{ fontSize: 12 }}>{c.sub}</Mono>
        </View>
      ))}
    </View>
  );
}

// The DevDeck pass, laid out like the web card at phone width: main part, tear line, stub.
export type CardRef = ComponentRef<typeof View>;

export default function CardView({ data, ref }: { data: CardData; ref?: React.Ref<CardRef> }) {
  const { profile } = data;
  const gh = statOf(data, 'github');
  const lc = statOf(data, 'leetcode');
  const cf = statOf(data, 'codeforces');
  const featured = data.projects.filter((p) => p.features?.length).slice(0, 2);
  const cols = [
    gh && { n: gh.publicRepos, label: 'GitHub repos', sub: `${gh.totalStars} stars` },
    lc && { n: lc.solved, label: 'LeetCode solved', sub: `${lc.medium} medium, ${lc.hard} hard` },
    cf && { n: cf.rating ?? '--', label: 'Codeforces rating', sub: cf.rank ?? 'unrated' },
  ].filter(Boolean) as StatCol[];

  return (
    <View ref={ref} collapsable={false} style={st.ticket}>
      <View style={st.main}>
        {data.hasBanner && <Image source={{ uri: imageUrl(profile.username, 'banner', data.bannerVersion) }} style={st.banner} accessibilityIgnoresInvertColors />}
        <View style={st.top}><Label ink>Devdeck pass</Label><Label>@{profile.username}</Label></View>
        <View style={{ gap: 12 }}>
          <Display size={52} accessibilityRole="header">{profile.name}</Display>
          {profile.headline ? <Mono>{profile.headline}</Mono> : null}
          {profile.bio ? <Text style={st.bio}>{profile.bio}</Text> : null}
        </View>
        {cols.length > 0 ? <StatRow cols={cols} /> : <Label style={{ paddingTop: 8 }}>No stats synced yet</Label>}
        {featured.length > 0 && (
          <View style={st.projects}>
            {featured.map((p) => (
              <View key={p.id} style={{ gap: 8 }}>
                <Label ink>{p.title}</Label>
                {p.features.map((f) => <Mono key={f} muted style={{ fontSize: 13 }}>•  {f}</Mono>)}
              </View>
            ))}
          </View>
        )}
      </View>
      <Perforation />
      <View style={st.stub}>
        <Avatar name={profile.name} uri={data.hasAvatar ? imageUrl(profile.username, 'avatar', data.avatarVersion) : null} size={88} />
        <Barcode />
        <View>
          <Label>Profile</Label>
          <Mono>devdeck.app/{profile.username}</Mono>
        </View>
      </View>
    </View>
  );
}

const st = StyleSheet.create({
  ticket: { backgroundColor: colors.ticket, borderWidth: 1.5, borderColor: colors.ink, borderRadius: 28, overflow: 'hidden' },
  main: { paddingHorizontal: 24, paddingVertical: 28, gap: 28 },
  banner: { width: '100%', height: 96, borderRadius: 10 },
  top: { flexDirection: 'row', justifyContent: 'space-between' },
  bio: { fontFamily: fonts.body, fontSize: 17, lineHeight: 25, color: colors.grey },
  stats: { flexDirection: 'row', borderTopWidth: 1, borderTopColor: colors.line },
  stat: { flex: 1, paddingTop: 20, paddingLeft: 10, paddingRight: 4, borderLeftWidth: 1, borderLeftColor: colors.line, gap: 6 },
  statLabel: { fontSize: 10, letterSpacing: 0.6 },
  projects: { gap: 20, paddingTop: 20, borderTopWidth: 1, borderTopColor: colors.line },
  stub: { paddingHorizontal: 24, paddingVertical: 28, gap: 24 },
});
