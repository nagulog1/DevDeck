import { useEffect, useState } from 'react';
import { Image, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { api } from '../lib/api';
import { imageUrl } from '../lib/config';
import { colors } from '../theme';
import { Actions, Body, Btn, Display, Label, Mono, s } from './ui';

type Kind = 'avatar' | 'banner';
const LIMIT: Record<Kind, number> = { avatar: 1024 * 1024, banner: 2 * 1024 * 1024 };
const TYPES = ['image/png', 'image/jpeg', 'image/webp'];

// Profile picture + banner. The web uses a file input; here it is the photo library, with cropping
// to the right shape, and the image is uploaded straight away (no Save needed), same as the web.
export default function ProfileMedia({ enabled, username, onMessage }: { enabled: boolean; username: string; onMessage: (m: string) => void }) {
  const [bust, setBust] = useState(0);
  const [has, setHas] = useState<Record<Kind, boolean>>({ avatar: false, banner: false });
  const [busy, setBusy] = useState<Kind | null>(null);

  useEffect(() => {
    if (!enabled) return;
    api.card(username).then((c) => setHas({ avatar: !!c.hasAvatar, banner: !!c.hasBanner })).catch(() => {});
  }, [enabled, username]);

  const pick = async (kind: Kind) => {
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'], allowsEditing: true, aspect: kind === 'avatar' ? [1, 1] : [3, 1], quality: 0.85,
    });
    if (res.canceled || !res.assets?.[0]) return;
    const a = res.assets[0];
    const mimeType = a.mimeType ?? 'image/jpeg';
    if (!TYPES.includes(mimeType)) return onMessage('Use a PNG, JPEG or WebP image.');
    if (a.fileSize && a.fileSize > LIMIT[kind]) return onMessage(`That image is over ${LIMIT[kind] / 1024 / 1024} MB.`);
    setBusy(kind);
    try {
      await api.uploadImage(kind, { uri: a.uri, name: a.fileName ?? `${kind}.jpg`, mimeType });
      setHas((h) => ({ ...h, [kind]: true })); setBust(Date.now()); onMessage(`${kind} updated.`);
    } catch (err: any) { onMessage(err.message); }
    finally { setBusy(null); }
  };
  const remove = async (kind: Kind) => {
    try { await api.deleteImage(kind); setHas((h) => ({ ...h, [kind]: false })); }
    catch (err: any) { onMessage(err.message); }
  };

  return (
    <View style={{ gap: 8 }}>
      <Label>Photos</Label>
      {!enabled && <Body muted>Save your username below first, then you can add a picture and banner.</Body>}
      {(['avatar', 'banner'] as Kind[]).map((kind) => (
        <View key={kind} style={s.item}>
          <View style={{ flexDirection: 'row', gap: 16, alignItems: 'center' }}>
            {has[kind] && (
              <Image source={{ uri: imageUrl(username, kind, bust) }} accessibilityIgnoresInvertColors
                style={{ height: 56, width: kind === 'avatar' ? 56 : 140, borderRadius: kind === 'avatar' ? 28 : 8, backgroundColor: colors.line }} />
            )}
            <View>
              <Display size={20} style={{ letterSpacing: -0.4 }}>{kind === 'avatar' ? 'Profile picture' : 'Banner'}</Display>
              <Mono muted>PNG, JPEG or WebP · max {LIMIT[kind] / 1024 / 1024} MB</Mono>
            </View>
          </View>
          <Actions>
            <Btn small title={has[kind] ? 'Replace' : 'Upload'} disabled={!enabled} busy={busy === kind} onPress={() => pick(kind)} />
            {has[kind] && <Btn small title="Remove" onPress={() => remove(kind)} />}
          </Actions>
        </View>
      ))}
    </View>
  );
}
