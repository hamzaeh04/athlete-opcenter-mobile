import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';

import type { RootStackParamList } from '../../navigation/types';
import { colors, fonts, radii } from '../../theme';
import { OutlineButton } from '../../components/ui';
import { IconSquare } from '../../components/app';
import { findExercise } from '../../state/workout';
import { CloseSm, Loop, PlayLg, VideoOff } from '../../assets/icons';

type Props = NativeStackScreenProps<RootStackParamList, 'FormVideo'>;

const LOOP_MS = 10000;
const DEFAULT_CUES = ['Move with control through the full range.', 'Brace your core before each rep.', 'Stop if anything hurts.'];

export default function FormVideoModal({ navigation, route }: Props) {
  const exercise = findExercise(route.params.exerciseId);
  const name = route.params.name ?? exercise?.name ?? '';
  // Only the original lift has footage in the sample data; swaps fall back to text cues.
  const hasVideo = !route.params.name && !!exercise?.hasVideo;
  const cues = exercise?.cues ?? DEFAULT_CUES;

  return (
    <View style={s.root}>
      <Pressable style={s.backdrop} onPress={navigation.goBack} accessibilityLabel="Dismiss" />
      <View style={s.card}>
        <View style={s.head}>
          <View style={{ flex: 1 }}>
            <Text style={s.eyebrow}>Form video</Text>
            <Text style={s.title} numberOfLines={1}>
              {name}
            </Text>
          </View>
          <IconSquare icon={CloseSm} tone="surface" size={40} onPress={navigation.goBack} label="Close" />
        </View>

        {hasVideo ? (
          <Player />
        ) : (
          <View style={s.unavailable}>
            <VideoOff width={18} height={18} />
            <Text style={s.unavailableText}>Video not available — text cues only.</Text>
          </View>
        )}

        <Text style={s.cuesLabel}>Form cues</Text>
        {cues.map((cue, i) => (
          <View key={cue} style={[s.cue, { paddingTop: i ? 10 : 8 }]}>
            <View style={s.cueNum}>
              <Text style={s.cueNumText}>{i + 1}</Text>
            </View>
            <Text style={s.cueText}>{cue}</Text>
          </View>
        ))}

        <View style={{ paddingTop: 10 }}>
          <OutlineButton label="Close" onPress={navigation.goBack} />
        </View>
      </View>
    </View>
  );
}

/** Player chrome from the design. Playback is simulated until clip URLs come from the exercise library. */
function Player() {
  const [playing, setPlaying] = useState(false);
  const progress = useRef(new Animated.Value(0.4)).current;

  useEffect(() => {
    if (!playing) {
      progress.stopAnimation();
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(progress, { toValue: 1, duration: LOOP_MS * 0.6, easing: Easing.linear, useNativeDriver: false }),
        Animated.timing(progress, { toValue: 0, duration: 0, useNativeDriver: false }),
        Animated.timing(progress, { toValue: 0.4, duration: LOOP_MS * 0.4, easing: Easing.linear, useNativeDriver: false }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [playing, progress]);

  const width = progress.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] });

  return (
    <View style={s.player}>
      <Svg style={StyleSheet.absoluteFill} viewBox="0 0 320 200" preserveAspectRatio="none">
        <Defs>
          <RadialGradient id="g" cx="160" cy="80" rx="200" ry="200" gradientUnits="userSpaceOnUse">
            <Stop offset="0" stopColor="#2a2410" />
            <Stop offset="0.7" stopColor="#121217" />
          </RadialGradient>
        </Defs>
        <Rect width="320" height="200" fill="url(#g)" />
      </Svg>
      <View style={s.pills}>
        <View style={s.pill}>
          <Loop width={12} height={12} />
          <Text style={s.pillText}>Loop 8–12 s</Text>
        </View>
        <View style={s.pill}>
          <Text style={s.pillText}>Muted</Text>
        </View>
      </View>
      <Pressable onPress={() => setPlaying((p) => !p)} style={[s.play, playing && { opacity: 0.6 }]} accessibilityLabel={playing ? 'Pause' : 'Play'}>
        <PlayLg width={26} height={26} />
      </Pressable>
      <View style={s.track}>
        <Animated.View style={[s.trackFill, { width }]} />
      </View>
      <View style={[s.pill, s.source]}>
        <Text style={s.pillText}>MuscleWiki</Text>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, justifyContent: 'center', paddingHorizontal: 16 },
  backdrop: { position: 'absolute', inset: 0, backgroundColor: 'rgba(0,0,0,0.62)' },
  card: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 24,
    padding: 18,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 30 },
    shadowOpacity: 0.7,
    shadowRadius: 40,
  },
  head: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  eyebrow: { fontFamily: fonts.extrabold, fontSize: 11, letterSpacing: 1.8, textTransform: 'uppercase', color: colors.gold },
  title: { fontFamily: fonts.extrabold, fontSize: 20, color: colors.text, paddingTop: 4 },

  player: {
    marginTop: 14,
    height: 200,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  pills: { position: 'absolute', top: 12, left: 12, flexDirection: 'row', gap: 6 },
  pill: { height: 24, flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 10, borderRadius: 12, backgroundColor: 'rgba(0,0,0,0.6)' },
  pillText: { fontFamily: fonts.bold, fontSize: 11, letterSpacing: 0.3, color: colors.textMuted },
  play: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: 'rgba(212,160,23,0.92)',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: colors.gold,
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.35,
    shadowRadius: 30,
  },
  track: { position: 'absolute', left: 12, right: 12, top: 157, height: 3, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.15)', overflow: 'hidden' },
  trackFill: { height: 3, borderRadius: 2, backgroundColor: colors.gold },
  source: { position: 'absolute', right: 12, top: 162 },

  unavailable: {
    marginTop: 14,
    flexDirection: 'row',
    gap: 10,
    padding: 14,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: colors.borderStrong,
  },
  unavailableText: { flex: 1, fontFamily: fonts.regular, fontSize: 13, lineHeight: 19, color: colors.textWarm },

  cuesLabel: { fontFamily: fonts.semibold, fontSize: 12, letterSpacing: 0.8, textTransform: 'uppercase', color: colors.textMuted, paddingTop: 16 },
  cue: { flexDirection: 'row', gap: 12 },
  cueNum: { width: 24, height: 24, borderRadius: 12, backgroundColor: colors.goldTint, alignItems: 'center', justifyContent: 'center' },
  cueNumText: { fontFamily: fonts.extrabold, fontSize: 12, color: colors.gold },
  cueText: { flex: 1, fontFamily: fonts.regular, fontSize: 14, lineHeight: 20, color: colors.textCue },
});
