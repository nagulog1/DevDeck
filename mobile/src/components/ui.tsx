import { ReactNode } from 'react';
import {
  ActivityIndicator, Image, Pressable, ScrollView, StyleProp, StyleSheet, Text, TextInput, TextProps, TextStyle, View, ViewStyle,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, fonts, track } from '../theme';

// Text styles mirror the web's .display / .label / .mono / .muted classes.
export function Display({ size = 40, style, ...p }: TextProps & { size?: number }) {
  return <Text {...p} style={[{ fontFamily: fonts.display, fontSize: size, lineHeight: size * 1.02, letterSpacing: track(size), color: colors.ink }, style]} />;
}
export function Label({ ink, style, ...p }: TextProps & { ink?: boolean }) {
  return <Text {...p} style={[s.label, ink && { color: colors.ink }, style]} />;
}
export function Mono({ muted, style, ...p }: TextProps & { muted?: boolean }) {
  return <Text {...p} style={[s.mono, muted && { color: colors.grey }, style]} />;
}
export function Body({ muted, style, ...p }: TextProps & { muted?: boolean }) {
  return <Text {...p} style={[s.body, muted && { color: colors.grey }, style]} />;
}

// ghostLight is the outline button on an ink panel (the sign-in panel).
type BtnKind = 'dark' | 'ghost' | 'light' | 'ghostLight';
export function Btn({ title, onPress, kind = 'ghost', disabled, busy, style, small }: {
  title: string; onPress?: () => void; kind?: BtnKind; disabled?: boolean; busy?: boolean; style?: StyleProp<ViewStyle>; small?: boolean;
}) {
  const fg = kind === 'dark' || kind === 'ghostLight' ? colors.paper : colors.ink;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled || busy}
      onPress={onPress}
      style={({ pressed }) => [
        s.btn, small && s.btnSmall,
        kind === 'dark' && { backgroundColor: colors.ink },
        kind === 'light' && { backgroundColor: colors.paper, borderColor: colors.paper },
        kind === 'ghostLight' && { borderColor: colors.panelText },
        (disabled || busy) && { opacity: 0.4 },
        pressed && { opacity: 0.75 },
        style,
      ]}
    >
      {busy ? <ActivityIndicator size="small" color={fg} /> : <Text style={[s.btnText, { color: fg }]}>{title}</Text>}
    </Pressable>
  );
}

export function Actions({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[s.actions, style]}>{children}</View>;
}

export function Field({ label, value, onChange, placeholder, multiline, editable = true, autoCapitalize = 'none', keyboardType }: {
  label: string; value: string; onChange: (v: string) => void; placeholder?: string; multiline?: boolean; editable?: boolean;
  autoCapitalize?: 'none' | 'sentences' | 'words'; keyboardType?: 'default' | 'url' | 'email-address';
}) {
  return (
    <View style={s.field}>
      <Label>{label}</Label>
      <TextInput
        accessibilityLabel={label}
        value={value}
        onChangeText={onChange}
        placeholder={placeholder}
        placeholderTextColor={colors.grey}
        multiline={multiline}
        editable={editable}
        autoCapitalize={autoCapitalize}
        autoCorrect={false}
        keyboardType={keyboardType}
        style={[s.input, multiline && { minHeight: 96, textAlignVertical: 'top' }, !editable && { opacity: 0.5 }]}
      />
    </View>
  );
}

export function Notice({ children }: { children: ReactNode }) {
  if (!children) return null;
  return <View style={s.notice} accessibilityLiveRegion="polite"><Mono>{children}</Mono></View>;
}

export function Hairline({ style }: { style?: StyleProp<ViewStyle> }) {
  return <View style={[{ height: 1, backgroundColor: colors.line }, style]} />;
}

export function Dot({ on = true }: { on?: boolean }) {
  return <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: on ? colors.accent : 'transparent' }} />;
}

export const initials = (name: string) => name.split(/\s+/).filter(Boolean).map((w) => w[0]).slice(0, 2).join('').toUpperCase();

export function Avatar({ uri, name, size = 96, letters = 2 }: { uri?: string | null; name: string; size?: number; letters?: 1 | 2 }) {
  const box: ViewStyle = { width: size, height: size, borderRadius: size / 2, borderWidth: 1.5, borderColor: colors.ink, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.ticket, overflow: 'hidden' };
  if (uri) return <Image source={{ uri }} style={box as any} accessibilityIgnoresInvertColors />;
  const t = letters === 1 ? name.slice(0, 1).toUpperCase() : initials(name);
  return <View style={box} accessible={false}><Display size={size * 0.42}>{t}</Display></View>;
}

// A page: paper background, safe areas, scrolling content with the web's 24px gutter.
export function Screen({ children, header, contentStyle, scroll = true }: {
  children: ReactNode; header?: ReactNode; contentStyle?: StyleProp<ViewStyle>; scroll?: boolean;
}) {
  return (
    <SafeAreaView style={s.screen} edges={['top', 'left', 'right']}>
      {header}
      {scroll
        ? <ScrollView contentContainerStyle={[s.content, contentStyle]} keyboardShouldPersistTaps="handled">{children}</ScrollView>
        : <View style={[s.content, { flex: 1 }, contentStyle]}>{children}</View>}
    </SafeAreaView>
  );
}

export function Loading({ text = 'Loading' }: { text?: string }) {
  return <View style={{ paddingVertical: 48, alignItems: 'center', gap: 12 }}><ActivityIndicator color={colors.ink} /><Label>{text}</Label></View>;
}

export const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.paper },
  content: { paddingHorizontal: 24, paddingTop: 28, paddingBottom: 56, gap: 28 },
  label: { fontFamily: fonts.mono, fontSize: 11, letterSpacing: 1.1, textTransform: 'uppercase', color: colors.grey } as TextStyle,
  mono: { fontFamily: fonts.mono, fontSize: 13, lineHeight: 19, color: colors.ink },
  body: { fontFamily: fonts.body, fontSize: 16, lineHeight: 24, color: colors.ink },
  btn: { borderRadius: 999, borderWidth: 1.5, borderColor: colors.ink, paddingVertical: 14, paddingHorizontal: 22, alignItems: 'center', justifyContent: 'center', minHeight: 48 },
  btnSmall: { paddingVertical: 10, paddingHorizontal: 16, minHeight: 40 },
  btnText: { fontFamily: fonts.monoMedium, fontSize: 12, letterSpacing: 1.2, textTransform: 'uppercase' },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  field: { gap: 10 },
  input: { fontFamily: fonts.body, fontSize: 18, color: colors.ink, borderBottomWidth: 1.5, borderBottomColor: colors.ink, paddingVertical: 12, paddingHorizontal: 0 },
  notice: { paddingVertical: 12, paddingHorizontal: 16, borderWidth: 1, borderColor: colors.line, borderRadius: 12 },
  item: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-start', gap: 16, paddingVertical: 16, borderBottomWidth: 1, borderBottomColor: colors.line },
});
