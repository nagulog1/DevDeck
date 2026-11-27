import { Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import Svg, { Path, Rect } from 'react-native-svg';
import { colors, fonts } from '../theme';

// The devdeck mark: a terminal card in front of a tilted orange card (same geometry as frontend/src/components/Logo.tsx).
export function LogoMark({ size = 32, ink = colors.ink, ticket = colors.ticket }: { size?: number; ink?: string; ticket?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 64 64">
      <Rect x="20" y="3" width="35" height="44" rx="6" transform="rotate(12 37 25)" fill={colors.accent} />
      <Rect x="3" y="17" width="35" height="44" rx="6" fill={ink} />
      <Path d="M11 32l7 6-7 6" fill="none" stroke={ticket} strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round" />
      <Path d="M22 45h8" fill="none" stroke={ticket} strokeWidth="3.6" strokeLinecap="round" />
    </Svg>
  );
}

export default function Logo({ to = '/', size = 24, light }: { to?: string; size?: number; light?: boolean }) {
  const ink = light ? colors.paper : colors.ink;
  return (
    <Pressable accessibilityRole="link" accessibilityLabel="devdeck home" onPress={() => router.navigate(to as any)} hitSlop={8}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <LogoMark size={size + 6} ink={ink} ticket={light ? colors.ink : colors.ticket} />
        <Text style={{ fontFamily: fonts.display, fontSize: size, letterSpacing: size * -0.03, color: ink }}>devdeck</Text>
      </View>
    </Pressable>
  );
}
