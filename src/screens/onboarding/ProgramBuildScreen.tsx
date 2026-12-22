import { useEffect, useState } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';

import type { RootStackParamList } from '../../navigation/types';
import { fonts, goldDiagonal, goldHorizontal, makeStyles, useTheme } from '../../theme';
import { SPORTS, useOnboarding } from '../../state/onboarding';
import { BuildTarget, CheckSm } from '../../assets/icons';

type Props = NativeStackScreenProps<RootStackParamList, 'ProgramBuild'>;

const STEP_MS = 700;

export default function ProgramBuildScreen({ navigation, route }: Props) {
  const { colors } = useTheme();
  const s = useStyles();
  const { state } = useOnboarding();
  const firstName = state.name.trim().split(/\s+/)[0] || 'you';

  // The API lists what it set up for this athlete (sport, age tier, ACL work…).
  const steps = route.params?.steps ?? [
    ...state.sports.map((id) => `Loading ${SPORTS[id].name} – ${state.positions[id] ?? ''} exercises`),
    ...(state.gender === 'female' ? ['Adding ACL-prevention & glute/hip work'] : []),
    'Starting Foundation phase',
    'Mapping gym, home & bodyweight options',
    "Preparing today's meal guide",
  ];

  const [done, setDone] = useState(0);
  const [progress] = useState(() => new Animated.Value(0));
  const [spin] = useState(() => new Animated.Value(0));

  useEffect(() => {
    const loop = Animated.loop(Animated.timing(spin, { toValue: 1, duration: 1400, easing: Easing.linear, useNativeDriver: true }));
    loop.start();
    return () => loop.stop();
  }, [spin]);

  useEffect(() => {
    Animated.timing(progress, { toValue: done / steps.length, duration: 300, useNativeDriver: false }).start();
    if (done >= steps.length) {
      const t = setTimeout(() => navigation.reset({ index: 0, routes: [{ name: 'Main' }] }), 500);
      return () => clearTimeout(t);
    }
    const t = setTimeout(() => setDone((d) => d + 1), STEP_MS);
    return () => clearTimeout(t);
  }, [done, steps.length, navigation, progress]);

  const rotate = spin.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] });
  const width = progress.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] });

  return (
    <SafeAreaView style={s.screen} edges={['top', 'left', 'right', 'bottom']}>
      {/* radial-gradient: #1a1708 at center fading to #0a0a0f at 75% */}
      <Svg style={StyleSheet.absoluteFill} preserveAspectRatio="none" viewBox="0 0 390 797">
        <Defs>
          <RadialGradient id="glow" cx="195" cy="398.5" rx="380" ry="320" gradientUnits="userSpaceOnUse">
            <Stop offset="0" stopColor={colors.goldTint} />
            <Stop offset="0.75" stopColor={colors.bg} />
          </RadialGradient>
        </Defs>
        <Rect x="0" y="0" width="390" height="797" fill="url(#glow)" />
      </Svg>

      <View style={s.body}>
        <View style={s.hero}>
          <View style={s.ring}>
            <BuildTarget width={150} height={150} />
            <View style={s.ringTrack} />
            <Animated.View style={[s.ringSpinner, { transform: [{ rotate }] }]} />
          </View>
          <Text style={s.title}>Building your program</Text>
          <Text style={s.sub}>
            Personalising for {firstName} · {Math.min(done, steps.length)} of {steps.length} complete
          </Text>
        </View>

        <View style={s.bar}>
          <Animated.View style={{ width, height: 8 }}>
            <LinearGradient {...goldHorizontal} style={{ flex: 1, borderRadius: 4 }} />
          </Animated.View>
        </View>

        {steps.map((label, i) => {
          const complete = i < done;
          const active = i === done;
          return (
            <View key={label} style={s.row}>
              {complete ? (
                <LinearGradient {...goldDiagonal} style={[s.dot, { borderColor: colors.goldFill }]}>
                  <CheckSm width={14} height={14} />
                </LinearGradient>
              ) : (
                <View style={[s.dot, { borderColor: active ? colors.border : colors.borderStrong }]} />
              )}
              <Text style={[s.rowText, active && s.rowActive, !complete && !active && { color: colors.textFaint }]}>{label}</Text>
            </View>
          );
        })}
      </View>
    </SafeAreaView>
  );
}

const useStyles = makeStyles((colors) => ({
  screen: { flex: 1, backgroundColor: colors.bg },
  body: { flex: 1, paddingTop: 70, paddingHorizontal: 24 },
  hero: { alignItems: 'center' },
  ring: { width: 180, height: 180, borderRadius: 90, alignItems: 'center', justifyContent: 'center' },
  ringTrack: { position: 'absolute', inset: 0, borderRadius: 90, borderWidth: 2, borderColor: 'rgba(212,160,23,0.12)' },
  ringSpinner: {
    position: 'absolute',
    inset: 0,
    borderRadius: 90,
    borderWidth: 3,
    borderColor: 'transparent',
    borderTopColor: colors.gold,
  },
  title: { fontFamily: fonts.extrabold, fontSize: 28, letterSpacing: -0.5, color: colors.text, paddingTop: 30 },
  sub: { fontFamily: fonts.regular, fontSize: 14, color: colors.textMuted, paddingTop: 6 },
  bar: { height: 8, borderRadius: 4, backgroundColor: colors.divider, overflow: 'hidden', marginTop: 24, marginBottom: 22 },
  row: { height: 40, flexDirection: 'row', alignItems: 'center', gap: 14 },
  dot: { width: 24, height: 24, borderRadius: 12, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  rowText: { fontFamily: fonts.medium, fontSize: 15, color: colors.text, flexShrink: 1 },
  rowActive: { fontFamily: fonts.bold, color: colors.gold },
}));
