import { useEffect, useRef, useState } from 'react';
import { Platform, Share, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import * as Clipboard from 'expo-clipboard';
import * as Sharing from 'expo-sharing';
import * as WebBrowser from 'expo-web-browser';
import { captureRef } from 'react-native-view-shot';
import { api, CardData } from '../../lib/api';
import { cardLink, resumeUrl, shareLink } from '../../lib/config';
import { useAuth } from '../../lib/auth';
import { colors } from '../../theme';
import CardView, { CardRef } from '../../components/CardView';
import Heatmap from '../../components/Heatmap';
import Nav from '../../components/Nav';
import { Actions, Btn, Label, Loading, Mono, Notice, Screen } from '../../components/ui';

// Public card. The web's "Download PNG" becomes "Save image": the card is captured as a PNG and handed to the
// share sheet, where Save Image / Save to Files / any app are offered. "Copy share link" becomes the native share sheet.
export default function CardPage() {
  const { username = '' } = useLocalSearchParams<{ username: string }>();
  const { user } = useAuth();
  const [data, setData] = useState<CardData | null>(null);
  const [error, setError] = useState('');
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);
  const ref = useRef<CardRef>(null);

  useEffect(() => {
    setData(null); setError('');
    api.card(username).then(setData).catch((e) => setError(e.message));
  }, [username]);

  const contest = data?.stats.find((s) => s.platform === 'leetcode')?.data?.contest;
  const contributions = data?.stats.find((s) => s.platform === 'github')?.data?.contributions;

  const saveImage = async () => {
    if (!ref.current) return;
    setSaving(true); setNote('');
    try {
      if (Platform.OS === 'web') {
        const uri = await captureRef(ref as any, { format: 'png', result: 'data-uri' });
        const a = document.createElement('a');
        a.href = uri; a.download = `devdeck-${username}.png`; a.click();
      } else {
        const uri = await captureRef(ref as any, { format: 'png', quality: 1, result: 'tmpfile', fileName: `devdeck-${username}` });
        if (await Sharing.isAvailableAsync()) await Sharing.shareAsync(uri, { mimeType: 'image/png', UTI: 'public.png', dialogTitle: 'Save your DevDeck card' });
        else setNote('Sharing is not available on this device.');
      }
    } catch (e: any) { setNote(e?.message ?? 'Could not save the image.'); }
    finally { setSaving(false); }
  };
  const share = async () => {
    try { await Share.share({ message: shareLink(username), url: shareLink(username), title: `${data?.profile.name} on DevDeck` }); }
    catch { /* dismissed */ }
  };
  const copy = async () => { await Clipboard.setStringAsync(cardLink(username)); setNote('Card link copied.'); };

  return (
    <Screen header={<Nav back right={!user ? <Btn small kind="dark" title="Make your card" onPress={() => router.push('/login')} /> : undefined} />}>
      {error ? <Label>{error}</Label> : null}
      {!data && !error && <Loading />}
      {data && (
        <>
          <CardView ref={ref} data={data} />
          <Actions>
            <Btn kind="dark" title="View portfolio" onPress={() => router.push(`/p/${username}`)} />
            <Btn title="Save image" busy={saving} onPress={saveImage} />
            <Btn title="Share link" onPress={share} />
            <Btn title="Copy link" onPress={copy} />
            {data.hasResume && <Btn title="View resume" onPress={() => WebBrowser.openBrowserAsync(resumeUrl(username))} />}
          </Actions>
          <Notice>{note}</Notice>
          {contest && (
            <Mono muted>
              LeetCode contests: rating {contest.rating} · {contest.attended} attended
              {contest.topPercentage != null ? ` · top ${Number(contest.topPercentage).toFixed(1)}%` : ''}
            </Mono>
          )}
          {data.badges.length > 0 && (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {data.badges.map((b) => (
                <View key={b.id} style={{ paddingVertical: 6, paddingHorizontal: 12, borderWidth: 1, borderColor: colors.line, borderRadius: 999 }}>
                  <Mono style={{ fontSize: 12 }}>{b.label}</Mono>
                </View>
              ))}
            </View>
          )}
          {contributions && <Heatmap startDate={contributions.startDate} counts={contributions.counts} total={contributions.total} />}
        </>
      )}
    </Screen>
  );
}
