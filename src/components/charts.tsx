import { View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Circle, Line, Polyline } from 'react-native-svg';

import { useTheme } from '../theme';

/** Small trend line with an end dot (Sport Metrics rows). */
export function Sparkline({ values, width = 96, height = 34 }: { values: number[]; width?: number; height?: number }) {
  const { colors } = useTheme();
  if (values.length < 2) return <View style={{ width, height }} />;
  const pad = 4;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const pts = values.map((v, i) => [pad + (i / (values.length - 1)) * (width - pad * 2), height - pad - ((v - min) / span) * (height - pad * 2)]);
  const last = pts[pts.length - 1];
  return (
    <Svg width={width} height={height}>
      <Polyline points={pts.map((p) => p.join(',')).join(' ')} fill="none" stroke={colors.gold} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
      <Circle cx={last[0]} cy={last[1]} r={3.5} fill={colors.gold} />
    </Svg>
  );
}

/** Consistency ring (Stats). */
export function Ring({ size = 190, stroke = 16, progress }: { size?: number; stroke?: number; progress: number }) {
  const { colors } = useTheme();
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  return (
    <Svg width={size} height={size} style={{ transform: [{ rotate: '-90deg' }] }}>
      <Circle cx={size / 2} cy={size / 2} r={r} stroke={colors.divider} strokeWidth={stroke} fill="none" />
      <Circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        stroke={colors.gold}
        strokeWidth={stroke}
        fill="none"
        strokeLinecap="round"
        strokeDasharray={`${c * Math.min(1, Math.max(0, progress))} ${c}`}
      />
    </Svg>
  );
}

/** Weekly bar chart; the last bar is highlighted gold. */
export function Bars({ values, height = 150 }: { values: number[]; height?: number }) {
  const { colors } = useTheme();
  const max = Math.max(...values, 1);
  return (
    <View style={{ height, flexDirection: 'row', alignItems: 'flex-end', gap: 8, borderBottomWidth: 1, borderBottomColor: colors.border }}>
      {values.map((v, i) => {
        const h = Math.max(6, (v / max) * (height - 10));
        const style = { flex: 1, height: h, borderTopLeftRadius: 8, borderTopRightRadius: 8, borderBottomLeftRadius: 4, borderBottomRightRadius: 4 };
        return i === values.length - 1 ? (
          <LinearGradient key={i} colors={[colors.goldLight, colors.goldDark]} style={style} />
        ) : (
          <View key={i} style={[style, { backgroundColor: colors.border }]} />
        );
      })}
    </View>
  );
}

/** Line chart with grid lines and hollow points; last point filled. */
export function TrendLine({ values, width, height = 120 }: { values: number[]; width: number; height?: number }) {
  const { colors } = useTheme();
  const padX = 10;
  const padY = 14;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const pts = values.map((v, i) => [padX + (i / Math.max(1, values.length - 1)) * (width - padX * 2), height - padY - ((v - min) / span) * (height - padY * 2)]);
  return (
    <Svg width={width} height={height}>
      {[0.15, 0.45, 0.75].map((f) => (
        <Line key={f} x1={0} x2={width} y1={height * f} y2={height * f} stroke={colors.divider} strokeWidth={1} />
      ))}
      <Polyline points={pts.map((p) => p.join(',')).join(' ')} fill="none" stroke={colors.gold} strokeWidth={2.5} strokeLinejoin="round" />
      {pts.map(([x, y], i) =>
        i === pts.length - 1 ? (
          <Circle key={i} cx={x} cy={y} r={6} fill={colors.gold} />
        ) : (
          <Circle key={i} cx={x} cy={y} r={4} fill={colors.surface} stroke={colors.gold} strokeWidth={2} />
        ),
      )}
    </Svg>
  );
}
