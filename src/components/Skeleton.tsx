import { useEffect, useState } from 'react';
import { Animated, DimensionValue, StyleProp, View, ViewStyle } from 'react-native';

import { radii, useTheme } from '../theme';

/** A softly pulsing placeholder block shown where content is still loading. */
export function Skeleton({ width = '100%', height = 14, radius = 8, style }: { width?: DimensionValue; height?: number; radius?: number; style?: StyleProp<ViewStyle> }) {
  const { colors } = useTheme();
  const [pulse] = useState(() => new Animated.Value(0.35));
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 0.8, duration: 700, useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 0.35, duration: 700, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [pulse]);
  return <Animated.View style={[{ width, height, borderRadius: radius, backgroundColor: colors.chip, opacity: pulse }, style]} />;
}

/** A card-shaped placeholder: a title line and a few rows. */
export function SkeletonCard({ rows = 3, style }: { rows?: number; style?: StyleProp<ViewStyle> }) {
  const { colors } = useTheme();
  return (
    <View style={[{ backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.divider, borderRadius: radii.card, padding: 16, gap: 12 }, style]}>
      <Skeleton width="45%" height={16} />
      {Array.from({ length: rows }, (_, i) => (
        <Skeleton key={i} width={i % 2 ? '70%' : '90%'} />
      ))}
    </View>
  );
}
