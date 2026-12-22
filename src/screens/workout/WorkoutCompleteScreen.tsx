import { StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';

import type { RootStackParamList } from '../../navigation/types';
import { fonts, goldDiagonal, makeStyles, useTheme } from '../../theme';
import { OutlineButton, PrimaryButton } from '../../components/ui';
import { Card, Footer, GlowCard, LinkText } from '../../components/app';
import { IconTile } from '../../components/onboarding';
import { SlideUp } from '../../components/SlideUp';
import { useSession } from '../../state/session';
import { useTraining } from '../../state/training';
import { CheckLg, GaugeGold, TrophyWhite, TrophyXs } from '../../assets/icons';

type Props = NativeStackScreenProps<RootStackParamList, 'WorkoutComplete'>;

export default function WorkoutCompleteScreen({ navigation, route }: Props) {
  const { colors } = useTheme();
  const s = useStyles();
  const { minutes, sets, volume, prs, title, unlocked, planTitle: finishedTitle, redo = [], counted = true } = route.params;
  const pr = prs[0];
  const training = useTraining();
  const block = useSession().me?.profile?.program.currentBlock ?? 'foundation';
  const planTitle = finishedTitle ?? training.days[training.today]?.plan?.title ?? 'Workout';
  const blockLabel = block === 'retest' ? '3RM Re-Test' : block.charAt(0).toUpperCase() + block.slice(1);

  const done = () => navigation.reset({ index: 0, routes: [{ name: 'Main' }] });

  return (
    <SafeAreaView style={s.screen} edges={['top', 'left', 'right']}>
      <View style={s.body}>
        <Svg style={StyleSheet.absoluteFill} viewBox="0 0 390 626" preserveAspectRatio="none">
          <Defs>
            <RadialGradient id="glow" cx="195" cy="313" rx="360" ry="260" gradientUnits="userSpaceOnUse">
              <Stop offset="0" stopColor={colors.completeGlow} />
              <Stop offset="0.75" stopColor={colors.bg} />
            </RadialGradient>
          </Defs>
          <Rect width="390" height="626" fill="url(#glow)" />
        </Svg>

        <View style={s.hero}>
          <SlideUp variant="pop" style={s.halo}>
            <View style={s.ring}>
              <LinearGradient {...goldDiagonal} style={s.badge}>
                <CheckLg width={44} height={44} />
              </LinearGradient>
            </View>
          </SlideUp>
          <Text style={s.title}>{title ? `${title} saved` : counted ? 'Workout complete' : 'Workout saved'}</Text>
          <Text style={s.sub}>
            {title ?? planTitle} · {blockLabel}
          </Text>
        </View>

        <View style={s.stats}>
          <Stat value={`${minutes} min`} label="Duration" />
          <Stat value={String(sets)} label="Sets" />
          <Stat value={`${volume.toLocaleString('en-US')} lb`} label="Volume" />
        </View>

        {unlocked ? (
          <GlowCard style={{ padding: 16, marginBottom: 12 }}>
            <Text style={s.eyebrow}>New phase unlocked</Text>
            <Text style={[s.prLift, { paddingTop: 8 }]}>{unlocked}</Text>
            <Text style={s.prNote}>You completed all 60 days of the previous phase.</Text>
          </GlowCard>
        ) : null}

        {pr ? (
          <SlideUp variant="pop">
          <GlowCard style={{ padding: 16 }}>
            <View style={s.prHead}>
              <Text style={s.eyebrow}>{prs.length > 1 ? `${prs.length} new PRs detected` : 'New PR detected'}</Text>
              <TrophyXs width={15} height={15} />
            </View>
            {prs.map((p) => (
              <View key={p.lift} style={s.prRow}>
                <Text style={s.prLift}>{p.lift}</Text>
                <Text style={s.prValue}>
                  {p.value} lb <Text style={s.prDelta}>+{p.delta}</Text>
                </Text>
              </View>
            ))}
            <Text style={s.prNote}>Your weight recommendations have been updated.</Text>
          </GlowCard>
          </SlideUp>
        ) : null}

        {redo.length ? (
          <Card style={[s.redo, { borderColor: colors.goldBorder }]}>
            <Text style={s.eyebrow}>One more go</Text>
            {redo.map((r) => (
              <Text key={r.lift} style={s.redoText}>
                <Text style={s.redoLift}>{r.lift}</Text>
                {r.value != null && r.best != null ? `: ${r.value} lb today, your best is ${r.best} lb.` : ': not quite your best today.'}
              </Text>
            ))}
            <Text style={s.prNote}>
              {redo.length === 1 ? 'It’s' : 'They’re'} added to your next workout. Match or beat your best to move on to the next phase.
            </Text>
          </Card>
        ) : null}

        <Card style={s.metrics}>
          <IconTile size={42} radius={12}>
            <GaugeGold width={20} height={20} />
          </IconTile>
          <View style={{ flex: 1 }}>
            <Text style={s.metricsTitle}>Sport metrics</Text>
            <Text style={s.metricsBody}>Log bat speed, sprint times and more to see how training moves them.</Text>
            <LinkText onPress={() => navigation.navigate('LogMetric')}>Log a metric</LinkText>
          </View>
        </Card>
      </View>

      <Footer>
        <PrimaryButton label="Done" onPress={done} />
        <View style={{ height: 10 }} />
        <OutlineButton
          label="View PR Board"
          icon={TrophyWhite}
          iconSize={17}
          onPress={() => {
            navigation.reset({ index: 0, routes: [{ name: 'Main', params: { screen: 'ProgressTab' } }] });
          }}
        />
      </Footer>
    </SafeAreaView>
  );
}

function Stat({ value, label }: { value: string; label: string }) {
  const s = useStyles();
  return (
    <Card style={s.stat}>
      <Text style={s.statValue} numberOfLines={1} adjustsFontSizeToFit>
        {value}
      </Text>
      <Text style={s.statLabel}>{label}</Text>
    </Card>
  );
}

const useStyles = makeStyles((colors) => ({
  redo: { padding: 16, marginTop: 12, gap: 6 },
  redoText: { fontFamily: fonts.regular, fontSize: 14, lineHeight: 20, color: colors.textMuted },
  redoLift: { fontFamily: fonts.bold, color: colors.text },
  screen: { flex: 1, backgroundColor: colors.bg },
  body: { flex: 1, paddingTop: 20, paddingHorizontal: 24 },
  hero: { alignItems: 'center' },
  // shadow: 0 0 0 10px rgba(212,160,23,0.08), 0 16px 40px rgba(212,160,23,0.25)
  halo: {
    padding: 10,
    borderRadius: 66,
    backgroundColor: 'rgba(212,160,23,0.08)',
    shadowColor: colors.goldFill,
    shadowOffset: { width: 0, height: 16 },
    shadowOpacity: 0.25,
    shadowRadius: 40,
  },
  ring: {
    width: 112,
    height: 112,
    borderRadius: 56,
    borderWidth: 3,
    borderColor: colors.gold,
    backgroundColor: colors.bg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badge: { width: 84, height: 84, borderRadius: 42, alignItems: 'center', justifyContent: 'center' },
  title: { fontFamily: fonts.extrabold, fontSize: 30, letterSpacing: -0.6, color: colors.text, paddingTop: 20 },
  sub: { fontFamily: fonts.regular, fontSize: 14, color: colors.textMuted, paddingTop: 4 },

  stats: { flexDirection: 'row', gap: 10, paddingTop: 18, paddingBottom: 12 },
  stat: { flex: 1, paddingHorizontal: 8, paddingVertical: 14, alignItems: 'center' },
  statValue: { fontFamily: fonts.black, fontSize: 20, color: colors.text },
  statLabel: { fontFamily: fonts.regular, fontSize: 12, color: colors.textCaption, paddingTop: 4 },

  prHead: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  eyebrow: { fontFamily: fonts.extrabold, fontSize: 11, letterSpacing: 1.8, textTransform: 'uppercase', color: colors.gold },
  prRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: 10 },
  prLift: { fontFamily: fonts.extrabold, fontSize: 18, color: colors.gold },
  prValue: { fontFamily: fonts.black, fontSize: 20, color: colors.gold },
  prDelta: { fontFamily: fonts.bold, fontSize: 13, color: colors.success },
  prNote: { fontFamily: fonts.regular, fontSize: 13, color: colors.textWarm, paddingTop: 6 },

  metrics: { marginTop: 12, flexDirection: 'row', alignItems: 'flex-start', gap: 14, padding: 16 },
  metricsTitle: { fontFamily: fonts.extrabold, fontSize: 16, color: colors.text },
  metricsBody: { fontFamily: fonts.regular, fontSize: 13, lineHeight: 18, color: colors.textCaption, paddingTop: 4, paddingBottom: 8 },
}));
