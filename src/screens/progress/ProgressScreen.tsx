import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { CompositeScreenProps } from '@react-navigation/native';
import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';

import type { MainTabParamList, RootStackParamList } from '../../navigation/types';
import { colors, fonts, goldDiagonal, goldHorizontal, radii } from '../../theme';
import { PrimaryButton } from '../../components/ui';
import { Card, GlowCard, LinkText } from '../../components/app';
import { IconTile, Segmented } from '../../components/onboarding';
import { Bars, Ring, Sparkline, TrendLine } from '../../components/charts';
import { SPORTS, SportId, useOnboarding } from '../../state/onboarding';
import { useWorkout } from '../../state/workout';
import {
  GROUP_COUNTS,
  METRICS,
  MONTHLY_PR,
  RANKING_THRESHOLD,
  SESSIONS,
  TIERS,
  tierFor,
  trendOf,
  useProgress,
  WEEKLY_WORKOUTS,
} from '../../state/progress';
import {
  ArrowRight18,
  ArrowRightMd,
  BoltGoldMd,
  DumbbellGold,
  Flame17,
  LayersGold,
  LockSm,
  PlusDark,
  PlusGoldSm,
  TrendDown18,
  TrendGold,
  TrendUp18,
  TrendUpMd,
  Trophy17,
  UsersGold,
} from '../../assets/icons';

type Props = CompositeScreenProps<BottomTabScreenProps<MainTabParamList, 'ProgressTab'>, NativeStackScreenProps<RootStackParamList>>;

export type ProgressTab = 'pr' | 'metrics' | 'stats' | 'history';
const TABS: { id: ProgressTab; label: string }[] = [
  { id: 'pr', label: 'PR Board' },
  { id: 'metrics', label: 'Sport Metrics' },
  { id: 'stats', label: 'Stats' },
  { id: 'history', label: 'History' },
];

export default function ProgressScreen({ navigation, route }: Props) {
  const [tab, setTab] = useState<ProgressTab>(route.params?.tab ?? 'pr');
  useEffect(() => {
    if (route.params?.tab) setTab(route.params.tab);
  }, [route.params?.tab]);

  return (
    <SafeAreaView style={s.screen} edges={['top', 'left', 'right']}>
      <View style={s.header}>
        <Text style={s.headerTitle}>Progress</Text>
      </View>
      <View style={s.tabs}>
        {TABS.map((t) => {
          const on = t.id === tab;
          return (
            <Pressable key={t.id} onPress={() => setTab(t.id)} style={[s.tab, on && s.tabOn]}>
              <Text style={[s.tabText, on && s.tabTextOn]} numberOfLines={1}>
                {t.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
      <ScrollView contentContainerStyle={s.body} showsVerticalScrollIndicator={false}>
        {tab === 'pr' ? <PRBoard onTest={() => navigation.navigate('ThreeRMTest')} /> : null}
        {tab === 'metrics' ? <Metrics onLog={(metric) => navigation.navigate('LogMetric', { metric })} /> : null}
        {tab === 'stats' ? <Stats /> : null}
        {tab === 'history' ? <History /> : null}
      </ScrollView>
    </SafeAreaView>
  );
}

function PRBoard({ onTest }: { onTest: () => void }) {
  const { state: profile } = useOnboarding();
  const { state: workout } = useWorkout();
  const sport: SportId = 'baseball';
  const count = GROUP_COUNTS[sport] ?? 0;
  const live = count >= RANKING_THRESHOLD;
  const gender = profile.gender === 'female' ? 'Female' : 'Male';
  const group = `${gender} · 16 · ${SPORTS[sport].name}`;

  return (
    <>
      <View style={s.prTop}>
        <LinearGradient {...goldDiagonal} style={[s.smallChip, { borderColor: colors.gold }]}>
          <Text style={[s.smallChipText, { fontFamily: fonts.extrabold, color: colors.bg }]}>{SPORTS[sport].name}</Text>
        </LinearGradient>
        {live ? <Text style={s.caption}>vs {group}</Text> : null}
      </View>

      {!live ? (
        <View style={s.gated}>
          <IconTile size={42} radius={12}>
            <UsersGold width={20} height={20} />
          </IconTile>
          <View style={{ flex: 1 }}>
            <Text style={s.gatedTitle}>Rankings coming soon</Text>
            <Text style={s.gatedBody}>
              Rankings unlock once {RANKING_THRESHOLD} athletes in your group ({group}) have logged a 3RM. Your personal records are below.
            </Text>
            <View style={s.gatedTrack}>
              <View style={[s.gatedFill, { width: `${(count / RANKING_THRESHOLD) * 100}%` }]} />
            </View>
            <Text style={s.gatedCount}>
              {count} of {RANKING_THRESHOLD} athletes
            </Text>
          </View>
        </View>
      ) : null}

      {workout.prs.map((pr) => {
        const tier = tierFor(pr.lift, pr.value);
        return (
          <Card key={pr.lift} style={s.prCard}>
            <View style={s.rowBetween}>
              <Text style={s.prLift}>
                {pr.lift} <Text style={s.prSuffix}>3RM</Text>
              </Text>
              <View style={s.prValue}>
                <Text style={s.prNum}>{pr.value}</Text>
                <Text style={s.prUnit}>lb</Text>
                {pr.trend === 'up' ? <TrendUpMd width={17} height={17} /> : <ArrowRightMd width={17} height={17} />}
              </View>
            </View>
            <Text style={s.prMeta}>
              Set {pr.date}
              {pr.prev ? ` · prev ${pr.prev} lb` : ''}
            </Text>
            <View style={s.tierRow}>
              {TIERS.map((_, i) =>
                live && i === tier ? (
                  <LinearGradient key={i} {...goldHorizontal} style={s.tierSeg} />
                ) : (
                  <View
                    key={i}
                    style={[s.tierSeg, { backgroundColor: !live ? colors.chip : i < tier ? 'rgba(212,160,23,0.28)' : '#23232b' }]}
                  />
                ),
              )}
            </View>
            {live ? (
              <View style={[s.tierRow, { paddingTop: 8 }]}>
                {TIERS.map((label, i) => (
                  <Text key={label} style={[s.tierLabel, i === tier && s.tierLabelOn]}>
                    {label}
                  </Text>
                ))}
              </View>
            ) : (
              <View style={s.locked}>
                <LockSm width={14} height={14} />
                <Text style={s.lockedText}>Ranking locked</Text>
              </View>
            )}
          </Card>
        );
      })}

      {live ? (
        <Pressable onPress={onTest}>
          <GlowCard style={s.next}>
            <BoltGoldMd width={20} height={20} />
            <Text style={s.nextText}>
              <Text style={{ fontFamily: fonts.extrabold }}>Next 3RM test</Text>
              <Text style={{ color: colors.textMuted }}> in 23 days</Text>
            </Text>
            <Text style={s.link}>Details</Text>
          </GlowCard>
        </Pressable>
      ) : null}
    </>
  );
}

function Metrics({ onLog }: { onLog: (metric?: string) => void }) {
  const { entries } = useProgress();
  const exit = entries.filter((e) => e.metric === 'exit').map((e) => e.value);
  const exitGain = exit.length > 1 ? Math.round(exit[exit.length - 1] - exit[0]) : 0;

  return (
    <>
      <GlowCard style={s.insight}>
        <IconTile size={40} radius={12}>
          <TrendGold width={20} height={20} />
        </IconTile>
        <View style={{ flex: 1 }}>
          <Text style={s.eyebrow}>Training insight</Text>
          <Text style={s.insightText}>
            Exit velocity is up <Text style={{ fontFamily: fonts.bold }}>+{exitGain} mph</Text> since your Power phase began — matching your trap bar
            deadlift gains.
          </Text>
        </View>
      </GlowCard>

      <Card style={{ paddingHorizontal: 16, marginTop: 12 }}>
        {METRICS.map((m, i) => {
          const list = entries.filter((e) => e.metric === m.id).sort((a, b) => a.date.getTime() - b.date.getTime());
          const last = list[list.length - 1];
          const values = list.map((e) => e.value);
          const trend = trendOf(m, values);
          const TrendIcon = trend === 'up' ? TrendUp18 : trend === 'down' ? TrendDown18 : ArrowRight18;
          return (
            <Pressable key={m.id} style={[s.metricRow, i > 0 && s.divided]} onPress={() => onLog(m.id)}>
              <View style={{ flex: 1 }}>
                <Text style={s.metricName}>{m.name}</Text>
                <Text style={[s.metricSub, !last && { color: colors.textFaint }]}>
                  {last ? `${last.value} ${m.unit} · ${last.date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}` : 'No entries yet'}
                </Text>
              </View>
              {last ? (
                <>
                  <Sparkline values={values} />
                  <TrendIcon width={18} height={18} />
                </>
              ) : (
                <View style={s.addRow}>
                  <PlusGoldSm width={15} height={15} />
                  <Text style={s.link}>Add</Text>
                </View>
              )}
            </Pressable>
          );
        })}
      </Card>

      <View style={{ paddingTop: 14 }}>
        <PrimaryButton label="Log metric" leadingIcon={PlusDark} onPress={() => onLog()} />
      </View>
    </>
  );
}

function Stats() {
  const [range, setRange] = useState<'week' | 'month' | 'all'>('month');
  // Sample aggregates until the stats API is connected.
  const data = {
    week: { done: 4, planned: 4, volume: 24800, label: 'THIS WEEK' },
    month: { done: 12, planned: 14, volume: 96400, label: 'THIS MONTH' },
    all: { done: 58, planned: 66, volume: 461200, label: 'ALL TIME' },
  }[range];
  const pct = Math.round((data.done / data.planned) * 100);

  return (
    <>
      <Segmented
        options={[
          { value: 'week', label: 'Week' },
          { value: 'month', label: 'Month' },
          { value: 'all', label: 'All time' },
        ]}
        value={range}
        onChange={setRange}
        style={{ marginBottom: 14 }}
      />
      <Card style={{ padding: 20, alignItems: 'center' }}>
        <View style={{ width: 190, height: 190, alignItems: 'center', justifyContent: 'center' }}>
          <View style={StyleSheet.absoluteFill}>
            <Ring progress={pct / 100} />
          </View>
          <Text style={s.ringValue}>
            {pct}
            <Text style={s.ringPct}>%</Text>
          </Text>
          <Text style={s.ringLabel}>{data.label}</Text>
        </View>
        <Text style={s.statTitle}>Consistency</Text>
        <Text style={s.statSub}>
          {data.done} of {data.planned} planned workouts completed
        </Text>
      </Card>
      <View style={{ flexDirection: 'row', gap: 12, paddingTop: 12 }}>
        <StatTile icon={<DumbbellGold width={18} height={18} />} value={String(data.done)} label="Workouts" />
        <StatTile icon={<LayersGold width={18} height={18} />} value={data.volume.toLocaleString('en-US')} label="Volume (lb)" />
      </View>
      <Card style={{ marginTop: 12, paddingHorizontal: 16, paddingVertical: 4 }}>
        <View style={s.statRow}>
          <View style={s.statRowLeft}>
            <Trophy17 width={17} height={17} />
            <Text style={s.statRowText}>All-time workouts</Text>
          </View>
          <Text style={s.statRowValue}>58</Text>
        </View>
        <View style={[s.statRow, s.divided]}>
          <View style={s.statRowLeft}>
            <Flame17 width={17} height={17} />
            <Text style={s.statRowText}>Current streak</Text>
          </View>
          <Text style={s.statRowValue}>4 weeks</Text>
        </View>
      </Card>
    </>
  );
}

function StatTile({ icon, value, label }: { icon: React.ReactNode; value: string; label: string }) {
  return (
    <Card style={{ flex: 1, padding: 16, alignItems: 'center' }}>
      {icon}
      <Text style={s.tileValue} numberOfLines={1} adjustsFontSizeToFit>
        {value}
      </Text>
      <Text style={s.tileLabel}>{label}</Text>
    </Card>
  );
}

function History() {
  const [lift, setLift] = useState<'Back Squat' | 'Bench Press'>('Back Squat');
  const [width, setWidth] = useState(310);
  const months = Array.from({ length: 6 }, (_, i) => {
    const d = new Date();
    d.setMonth(d.getMonth() - 5 + i);
    return d.toLocaleDateString('en-US', { month: 'short' });
  });
  const firstWeek = new Date();
  firstWeek.setDate(firstWeek.getDate() - 7 * 7);

  return (
    <View style={{ gap: 12 }}>
      <Card style={s.histCard}>
        <View style={s.rowBetween}>
          <Text style={s.cardTitle}>Workouts per week</Text>
          <Text style={s.caption}>Last 8 weeks</Text>
        </View>
        <View style={{ paddingTop: 10 }}>
          <Bars values={WEEKLY_WORKOUTS} />
        </View>
        <View style={[s.rowBetween, { paddingTop: 4 }]}>
          <Text style={s.caption}>{firstWeek.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</Text>
          <Text style={[s.caption, { fontFamily: fonts.bold, color: colors.gold }]}>This week · {WEEKLY_WORKOUTS[WEEKLY_WORKOUTS.length - 1]}</Text>
        </View>
      </Card>

      <Card style={s.histCard}>
        <View style={s.rowBetween}>
          <Text style={s.cardTitle}>Monthly PR trend</Text>
          <View style={{ flexDirection: 'row', gap: 6 }}>
            {(['Back Squat', 'Bench Press'] as const).map((l) =>
              l === lift ? (
                <LinearGradient key={l} {...goldDiagonal} style={[s.miniChip, { borderColor: colors.gold }]}>
                  <Text style={[s.smallChipText, { fontFamily: fonts.extrabold, color: colors.bg }]}>{l === 'Bench Press' ? 'Bench' : l}</Text>
                </LinearGradient>
              ) : (
                <Pressable key={l} style={s.miniChip} onPress={() => setLift(l)}>
                  <Text style={s.smallChipText}>{l === 'Bench Press' ? 'Bench' : l}</Text>
                </Pressable>
              ),
            )}
          </View>
        </View>
        <View style={{ paddingTop: 12 }} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
          <TrendLine values={MONTHLY_PR[lift]} width={width} />
        </View>
        <View style={[s.rowBetween, { paddingTop: 4 }]}>
          {months.map((m) => (
            <Text key={m} style={s.caption}>
              {m}
            </Text>
          ))}
        </View>
      </Card>

      <Card style={[s.histCard, { paddingTop: 12, paddingBottom: 4 }]}>
        <View style={s.rowBetween}>
          <Text style={s.cardTitle}>Recent sessions</Text>
          <LinkText>See all</LinkText>
        </View>
        {SESSIONS.slice(0, 2).map((sess, i) => (
          <View key={sess.title} style={[s.session, i > 0 && s.divided]}>
            <Text style={s.sessionText}>
              {sess.date.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })} ·{' '}
              <Text style={{ color: colors.text }}>{sess.title}</Text>
            </Text>
            <Text style={s.sessionMin}>{sess.minutes} min</Text>
          </View>
        ))}
      </Card>
    </View>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  header: { height: 60, alignItems: 'center', justifyContent: 'center', borderBottomWidth: 1, borderBottomColor: colors.divider },
  headerTitle: { fontFamily: fonts.bold, fontSize: 17, color: colors.text },
  tabs: { flexDirection: 'row' },
  tab: { flex: 1, alignItems: 'center', paddingTop: 12, paddingBottom: 11, borderBottomWidth: 1, borderBottomColor: colors.divider },
  tabOn: { borderBottomWidth: 3, borderBottomColor: colors.gold },
  tabText: { fontFamily: fonts.semibold, fontSize: 14, color: colors.textCaption },
  tabTextOn: { fontFamily: fonts.extrabold, color: colors.gold },
  body: { paddingTop: 14, paddingHorizontal: 20, paddingBottom: 24 },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  divided: { borderTopWidth: 1, borderTopColor: colors.divider },
  caption: { fontFamily: fonts.regular, fontSize: 12, color: colors.textCaption },
  link: { fontFamily: fonts.bold, fontSize: 14, color: colors.gold },
  eyebrow: { fontFamily: fonts.extrabold, fontSize: 11, letterSpacing: 1.8, textTransform: 'uppercase', color: colors.gold },
  cardTitle: { fontFamily: fonts.extrabold, fontSize: 16, color: colors.text },

  prTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingBottom: 14 },
  smallChip: { height: 34, paddingHorizontal: 12, borderRadius: 19, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface, justifyContent: 'center' },
  miniChip: { height: 30, paddingHorizontal: 12, borderRadius: 19, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface, justifyContent: 'center' },
  smallChipText: { fontFamily: fonts.semibold, fontSize: 12, color: colors.textSoft },
  gated: {
    flexDirection: 'row',
    gap: 12,
    padding: 16,
    marginBottom: 14,
    borderRadius: radii.card,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: 'rgba(212,160,23,0.5)',
    backgroundColor: 'rgba(26,23,8,0.5)',
  },
  gatedTitle: { fontFamily: fonts.extrabold, fontSize: 17, color: colors.text },
  gatedBody: { fontFamily: fonts.regular, fontSize: 13, lineHeight: 19, color: colors.textWarm, paddingTop: 4 },
  gatedTrack: { marginTop: 10, height: 6, borderRadius: 3, backgroundColor: '#23232b', overflow: 'hidden' },
  gatedFill: { height: 6, borderRadius: 3, backgroundColor: colors.gold },
  gatedCount: { fontFamily: fonts.regular, fontSize: 11, color: colors.textCaption, paddingTop: 5 },
  prCard: { paddingHorizontal: 16, paddingVertical: 14, marginBottom: 10 },
  prLift: { fontFamily: fonts.extrabold, fontSize: 17, color: colors.text },
  prSuffix: { fontFamily: fonts.semibold, color: colors.textDim },
  prValue: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  prNum: { fontFamily: fonts.black, fontSize: 20, color: colors.text },
  prUnit: { fontFamily: fonts.semibold, fontSize: 13, color: colors.textCaption },
  prMeta: { fontFamily: fonts.regular, fontSize: 13, color: colors.textCaption, paddingTop: 3 },
  tierRow: { flexDirection: 'row', gap: 4, paddingTop: 12 },
  tierSeg: { flex: 1, height: 8, borderRadius: 4 },
  tierLabel: { flex: 1, textAlign: 'center', fontFamily: fonts.semibold, fontSize: 10, color: colors.textFaint },
  tierLabelOn: { fontFamily: fonts.extrabold, color: colors.gold },
  locked: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingTop: 10 },
  lockedText: { fontFamily: fonts.regular, fontSize: 13, color: colors.textHint },
  next: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 14, marginTop: 2 },
  nextText: { flex: 1, fontFamily: fonts.regular, fontSize: 15, color: colors.gold },

  insight: { flexDirection: 'row', gap: 12, paddingHorizontal: 16, paddingVertical: 14 },
  insightText: { fontFamily: fonts.regular, fontSize: 14, lineHeight: 20, color: colors.gold, paddingTop: 4 },
  metricRow: { height: 62, flexDirection: 'row', alignItems: 'center', gap: 12 },
  metricName: { fontFamily: fonts.extrabold, fontSize: 16, color: colors.text },
  metricSub: { fontFamily: fonts.regular, fontSize: 13, color: colors.textCaption, paddingTop: 2 },
  addRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },

  ringValue: { fontFamily: fonts.black, fontSize: 44, letterSpacing: -1, color: colors.text },
  ringPct: { fontSize: 22, color: colors.gold },
  ringLabel: { fontFamily: fonts.semibold, fontSize: 12, letterSpacing: 1, color: colors.textCaption },
  statTitle: { fontFamily: fonts.extrabold, fontSize: 19, color: colors.text, paddingTop: 14 },
  statSub: { fontFamily: fonts.regular, fontSize: 14, color: colors.textCaption, paddingTop: 4 },
  tileValue: { fontFamily: fonts.black, fontSize: 30, color: colors.text, paddingTop: 4 },
  tileLabel: { fontFamily: fonts.regular, fontSize: 13, color: colors.textCaption },
  statRow: { height: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  statRowLeft: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  statRowText: { fontFamily: fonts.bold, fontSize: 15, color: colors.text },
  statRowValue: { fontFamily: fonts.black, fontSize: 17, color: colors.text },

  histCard: { paddingHorizontal: 16, paddingVertical: 14 },
  session: { height: 42, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  sessionText: { fontFamily: fonts.regular, fontSize: 14, color: colors.textMuted },
  sessionMin: { fontFamily: fonts.bold, fontSize: 14, color: colors.text },
});
