import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import * as WebBrowser from 'expo-web-browser';
import type { Portfolio, PortfolioItem, Project } from '../lib/api';
import { colors, fonts, track } from '../theme';
import { Display, Dot, Label } from './ui';

function timeAgo(iso: string): string {
  const mins = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
  if (mins < 60) return 'just now';
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours} hour${hours === 1 ? '' : 's'} ago`;
  const days = Math.round(hours / 24);
  if (days < 30) return `${days} day${days === 1 ? '' : 's'} ago`;
  const months = Math.round(days / 30);
  if (months < 12) return `${months} month${months === 1 ? '' : 's'} ago`;
  return `${Math.round(months / 12)} year(s) ago`;
}

const prettyDates = (d: string | null) => (d ? d.replace(/\s+[-–]\s+/g, ' — ') : '');
const open = (url: string | null) => { if (url) WebBrowser.openBrowserAsync(url); };

function Bullets({ items }: { items: string[] }) {
  return (
    <View style={{ gap: 8, marginTop: 14 }}>
      {items.map((d) => (
        <View key={d} style={{ flexDirection: 'row', gap: 10 }}>
          <Text style={[st.muted, { color: colors.accent }]}>•</Text>
          <Text style={[st.muted, { flex: 1 }]}>{d}</Text>
        </View>
      ))}
    </View>
  );
}

function Row({ dates, title, children, url }: { dates: string; title: string; children?: React.ReactNode; url?: string | null }) {
  const body = (
    <View style={st.row}>
      {dates ? <Label>{dates}</Label> : null}
      <Text style={st.title}>{title}</Text>
      {children}
    </View>
  );
  return url ? <Pressable accessibilityRole="link" onPress={() => open(url)}>{body}</Pressable> : body;
}

function Rows({ items, bullets }: { items: PortfolioItem[]; bullets: boolean }) {
  return (
    <>
      {items.map((it) => (
        <Row key={it.id} dates={prettyDates(it.dates)} title={`${it.title}${it.org ? ` at ${it.org}` : ''}`}>
          {it.location ? <Text style={[st.muted, { marginTop: 4 }]}>{it.location}</Text> : null}
          {it.details.length > 0 && (bullets
            ? <Bullets items={it.details} />
            : <View style={{ marginTop: 8, gap: 2 }}>{it.details.map((d) => <Text key={d} style={st.plain}>{d}</Text>)}</View>)}
        </Row>
      ))}
    </>
  );
}

const H = ({ children }: { children: string }) => <Display size={34} style={{ marginTop: 56, marginBottom: 12 }} accessibilityRole="header">{children}</Display>;

// The "About / Writing" part of the portfolio page, styled like the web's .pfx section.
export default function PortfolioView({ portfolio, bio, projects = [] }: { portfolio: Portfolio; bio: string | null; projects?: Project[] }) {
  const [tab, setTab] = useState<'about' | 'writing'>('about');
  const by = (k: string) => portfolio.items.filter((i) => i.kind === k);
  const education = by('education'), experience = by('experience'), writing = by('writing');
  const hasAbout = !!bio || education.length || experience.length || portfolio.skills.length || projects.length;
  if (!portfolio.status && !hasAbout && !writing.length) return null;

  return (
    <View style={{ marginTop: 40 }}>
      {portfolio.status ? (
        <View style={st.status}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <Dot /><Label>Right now{portfolio.status_at ? ` · ${timeAgo(portfolio.status_at)}` : ''}</Label>
          </View>
          <Text style={st.now}>{portfolio.status}</Text>
        </View>
      ) : null}
      {writing.length > 0 && (
        <View style={st.tabs} accessibilityRole="tablist">
          {(['about', 'writing'] as const).map((t) => (
            <Pressable key={t} accessibilityRole="tab" accessibilityState={{ selected: tab === t }} onPress={() => setTab(t)}
              style={[st.tab, tab === t && { borderBottomColor: colors.ink }]}>
              <Label ink={tab === t}>{t === 'about' ? 'About' : 'Writing'}</Label>
            </Pressable>
          ))}
        </View>
      )}
      {tab === 'about' || writing.length === 0 ? (
        <>
          {bio ? <Text style={st.bio}>{bio}</Text> : null}
          {education.length > 0 && <><H>Education</H><Rows items={education} bullets={false} /></>}
          {portfolio.skills.length > 0 && (
            <>
              <H>Skills</H>
              <View style={st.chips}>{portfolio.skills.map((s) => <Text key={s} style={st.chip}>{s}</Text>)}</View>
            </>
          )}
          {experience.length > 0 && <><H>Work Experience</H><Rows items={experience} bullets /></>}
          {projects.length > 0 && (
            <>
              <H>Side Projects</H>
              {projects.map((p, i) => (
                <Row key={p.id} url={p.url} dates={String(i + 1).padStart(2, '0')} title={p.title}>
                  {p.description ? <Text style={[st.muted, { marginTop: 4 }]}>{p.description}</Text> : null}
                  {p.features?.length > 0 && <Bullets items={p.features} />}
                </Row>
              ))}
            </>
          )}
        </>
      ) : (
        <View style={{ marginTop: 16 }}>
          {writing.map((w) => <Row key={w.id} url={w.url} dates={w.dates ?? ''} title={w.title} />)}
        </View>
      )}
    </View>
  );
}

const st = StyleSheet.create({
  status: { backgroundColor: colors.ticket, borderWidth: 1.5, borderColor: colors.ink, borderRadius: 28, padding: 22, gap: 14 },
  now: { fontFamily: fonts.display, fontSize: 22, lineHeight: 28, letterSpacing: track(22, -0.02), color: colors.ink },
  tabs: { flexDirection: 'row', gap: 28, marginTop: 48, borderBottomWidth: 1, borderBottomColor: colors.line },
  tab: { paddingBottom: 14, marginBottom: -1, borderBottomWidth: 2, borderBottomColor: 'transparent' },
  bio: { marginTop: 36, fontFamily: fonts.body, fontSize: 20, lineHeight: 29, letterSpacing: -0.2, color: colors.ink },
  row: { paddingVertical: 22, borderTopWidth: 1, borderTopColor: colors.line, gap: 8 },
  title: { fontFamily: fonts.display, fontSize: 22, lineHeight: 26, letterSpacing: track(22, -0.02), color: colors.ink },
  muted: { fontFamily: fonts.body, fontSize: 15, lineHeight: 22, color: colors.grey },
  plain: { fontFamily: fonts.mono, fontSize: 13, lineHeight: 19, color: colors.grey },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 8 },
  chip: { paddingVertical: 9, paddingHorizontal: 16, backgroundColor: colors.ticket, borderWidth: 1, borderColor: colors.line, borderRadius: 999, overflow: 'hidden', fontFamily: fonts.monoMedium, fontSize: 12, color: colors.ink },
});
