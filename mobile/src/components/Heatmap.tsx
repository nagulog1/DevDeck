import { ScrollView, View } from 'react-native';
import Svg, { Rect } from 'react-native-svg';
import { Label } from './ui';

const SHADES = ['#e7e4de', '#c9c6bf', '#9a978f', '#55534e', '#111111'];
const S = 11, G = 3;

// GitHub-style contribution grid: columns are weeks, rows are weekdays. Scrolls sideways on a phone,
// starting at the most recent weeks.
export default function Heatmap({ startDate, counts, total }: { startDate: string; counts: number[]; total: number }) {
  const offset = new Date(startDate + 'T00:00:00Z').getUTCDay();
  const cells = [...Array(offset).fill(-1), ...counts];
  const weeks = Math.ceil(cells.length / 7);
  const max = Math.max(1, ...counts);
  const level = (c: number) => (c <= 0 ? 0 : Math.min(4, Math.ceil((c / max) * 4)));
  return (
    <View style={{ gap: 10 }}>
      <Label>{total} contributions in the last year</Label>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} ref={(r) => { setTimeout(() => r?.scrollToEnd({ animated: false }), 0); }}>
        <Svg width={weeks * (S + G)} height={7 * (S + G)} accessibilityLabel={`${total} GitHub contributions in the last year`}>
          {cells.map((c, i) => c < 0 ? null : (
            <Rect key={i} x={Math.floor(i / 7) * (S + G)} y={(i % 7) * (S + G)} width={S} height={S} rx={2} fill={SHADES[level(c)]} />
          ))}
        </Svg>
      </ScrollView>
    </View>
  );
}
