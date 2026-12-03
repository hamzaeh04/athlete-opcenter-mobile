import { ReactNode, useEffect, useMemo, useState } from 'react';
import { Animated, PanResponder, StyleProp, StyleSheet, useWindowDimensions, View, ViewStyle } from 'react-native';

/**
 * The moving part of a bottom sheet or a centred card. The screen's own
 * backdrop fades with the navigator; this springs the panel in.
 *
 * - `sheet`: rises from the bottom; a downward drag on its top strip (the
 *   grabber) closes it, a short drag springs back.
 * - `pop`: a centred card that scales in.
 */
export function SlideUp({
  children,
  style,
  onDismiss,
  variant = 'sheet',
}: {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  /** Called after a drag-to-close; usually `navigation.goBack`. */
  onDismiss?: () => void;
  variant?: 'sheet' | 'pop';
}) {
  const { height } = useWindowDimensions();
  const [y] = useState(() => new Animated.Value(variant === 'sheet' ? Math.min(height * 0.6, 520) : 0));
  const [enter] = useState(() => new Animated.Value(variant === 'pop' ? 0 : 1));

  useEffect(() => {
    if (variant === 'sheet') Animated.spring(y, { toValue: 0, useNativeDriver: true, damping: 24, stiffness: 240, mass: 0.9 }).start();
    else Animated.spring(enter, { toValue: 1, useNativeDriver: true, damping: 18, stiffness: 260, mass: 0.8 }).start();
  }, [variant, y, enter]);

  const pan = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: (_, g) => g.dy > 4 && Math.abs(g.dy) > Math.abs(g.dx),
        onPanResponderMove: (_, g) => y.setValue(Math.max(0, g.dy)),
        onPanResponderRelease: (_, g) => {
          if (onDismiss && (g.dy > 110 || g.vy > 0.9)) {
            Animated.timing(y, { toValue: height, duration: 180, useNativeDriver: true }).start(() => onDismiss());
          } else {
            Animated.spring(y, { toValue: 0, useNativeDriver: true, damping: 20, stiffness: 280 }).start();
          }
        },
        onPanResponderTerminate: () => Animated.spring(y, { toValue: 0, useNativeDriver: true }).start(),
      }),
    [y, height, onDismiss],
  );

  if (variant === 'pop') {
    const scale = enter.interpolate({ inputRange: [0, 1], outputRange: [0.92, 1] });
    return <Animated.View style={[style, { opacity: enter, transform: [{ scale }] }]}>{children}</Animated.View>;
  }

  return (
    <Animated.View style={[style, { transform: [{ translateY: y }] }]}>
      {children}
      {onDismiss ? <View style={s.dragZone} {...pan.panHandlers} accessibilityLabel="Drag down to close" /> : null}
    </Animated.View>
  );
}

const s = StyleSheet.create({
  // Covers the grabber strip above the sheet's header (the close button sits below it).
  dragZone: { position: 'absolute', top: 0, left: 0, right: 0, height: 28 },
});
