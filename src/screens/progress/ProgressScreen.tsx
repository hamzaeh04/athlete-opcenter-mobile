import { useCallback, useState } from 'react';
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, type CompositeScreenProps } from '@react-navigation/native';
import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';

import type { MainTabParamList, RootStackParamList } from '../../navigation/types';
import { colors, fonts, goldDiagonal, radii } from '../../theme';
import { FormError, OutlineButton, PrimaryButton } from '../../components/ui';
import { Card, GlowCard, LinkText } from '../../components/app';
import { IconTile, Segmented } from '../../components/onboarding';
import { Bars, Ring, Sparkline, TrendLine } from '../../components/charts';
import { SPORTS, SportId } from '../../state/onboarding';
import { parseKey } from '../../state/calendar';
import { insightFrom, TIERS, trendOf, useProgress } from '../../state/progress';
import type { PersonalRecord, ProgressOverview, RangeStats } from '../../api/m3Types';
import {
  ArrowRight18,
  ArrowRightMd,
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

const BRACKET_LABEL = { junior: '14–15', intermediate: '16–17', senior: '18' } as const;

/** "2026-12-02" → "Dec 2". */
const shortDate = (date: string, year = false) =>
  parseKey(date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', ...(year ? { year: 'numeric' } : {}) });

export default function ProgressScreen({ navigation, route }: Props) {
  const [tab, setTab] = useState<ProgressTab>(route.params?.tab ?? 'pr');
  const { overview, loading, error, refresh } = useProgress();
  const [refreshing, setRefreshing] = useState(false);
  // A link to a specific tab (e.g. "View PR Board") switches to it, once per new link.
  const linkedTab = route.params?.tab;
  const [seenTab, setSeenTab] = useState(linkedTab);
  if (linkedTab !== seenTab) {
    setSeenTab(linkedTab);
    if (linkedTab) setTab(linkedTab);
  }

  // Fresh numbers each time the tab is opened (a workout may have just been finished).
  useFocusEffect(
    useCallback(() => {
      refresh();
    }, [refresh]),
  );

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
      <ScrollView
        contentContainerStyle={s.body}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              refresh().finally(() => setRefreshing(false));
            }}
            tintColor={colors.gold}
          />
        }
      >
        {tab === 'metrics' ? (
          <Metrics overview={overview} onLog={(metric) => navigation.navigate('LogMetric', { metric })} onAdd={() => navigation.navigate('CustomMetric')} />
        ) : !overview ? (
          loading ? (
            <ActivityIndicator color={colors.gold} style={{ paddingTop: 40 }} />
          ) : (
            <FormError message={error ?? 'Couldn’t load your progress.'} />
          )
        ) : (
          <>
            {tab === 'pr' ? <PRBoard overview={overview} /> : null}
            {tab === 'stats' ? <Stats overview={overview} /> : null}
            {tab === 'history' ? <History overview={overview} /> : null}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

function PRBoard({ overview }: { overview: ProgressOverview }) {
  const { count, threshold, group } = overview.rankings;
  const sport = group.sport as SportId | null;
  const live = count >= threshold;
  const groupLabel = [group.gender === 'female' ? 'Female' : group.gender === 'male' ? 'Male' : null, group.bracket ? BRACKET_LABEL[group.bracket] : null, sport ? SPORTS[sport]?.name : null]
    .filter(Boolean)
    .join(' · ');
  const stars = overview.prs.filter((p) => p.star);
  const others = overview.prs.filter((p) => !p.star);

  return (
    <>
      {sport ? (
        <View style={s.prTop}>
          <LinearGradient {...goldDiagonal} style={[s.smallChip, { borderColor: colors.gold }]}>
            <Text style={[s.smallChipText, { fontFamily: fonts.extrabold, color: colors.bg }]}>{SPORTS[sport]?.name ?? sport}</Text>
          </LinearGradient>
          <Text style={s.caption}>Personal records</Text>
        </View>
      ) : null}

      <View style={s.gated}>
        <IconTile size={42} radius={12}>
          <UsersGold width={20} height={20} />
        </IconTile>
        <View style={{ flex: 1 }}>
          <Text style={s.gatedTitle}>{live ? 'Rankings arriving soon' : 'Rankings coming soon'}</Text>
          <Text style={s.gatedBody}>
            {live
              ? `Your group (${groupLabel}) has enough athletes; percentile rankings switch on in an upcoming update. Your personal records are below.`
              : `Rankings unlock once ${threshold} athletes in your group (${groupLabel}) have a 3RM. Your personal records are below.`}
          </Text>
          <View style={s.gatedTrack}>
            <View style={[s.gatedFill, { width: `${Math.min(1, count / threshold) * 100}%` }]} />
          </View>
          <Text style={s.gatedCount}>
            {Math.min(count, threshold)} of {threshold} athletes
          </Text>
        </View>
      </View>

      {!overview.prs.length ? (
        <Card style={s.prCard}>
          <Text style={s.prLift}>No records yet</Text>
          <Text style={s.prMeta}>Log the weight on your sets during workouts. Your heaviest lifts, and your 3RMs, show up here.</Text>
        </Card>
      ) : null}

      {stars.map((pr) => (
        <PRCard key={pr.key} pr={pr} />
      ))}

      {others.length ? (
        <Card style={{ paddingHorizontal: 16, paddingVertical: 4, marginTop: 4 }}>
          <Text style={[s.cardTitle, { paddingTop: 12, paddingBottom: 4 }]}>Other bests</Text>
          {others.slice(0, 12).map((pr, i) => (
            <View key={pr.key} style={[s.session, i > 0 && s.divided]}>
              <Text style={[s.sessionText, { flex: 1 }]} numberOfLines={1}>
                <Text style={{ color: colors.text }}>{pr.name}</Text>
              </Text>
              <Text style={s.sessionMin}>
                {pr.weight} lb{pr.trend === 'up' ? ' ↑' : ''}
              </Text>
            </View>
          ))}
        </Card>
      ) : null}
    </>
  );
}

function PRCard({ pr }: { pr: PersonalRecord }) {
  const tested = pr.threeRm;
  const value = tested?.weight ?? pr.weight;
  const meta = [
    tested ? `3RM tested ${shortDate(tested.date)}` : `Best set ${shortDate(pr.date)}${pr.reps ? ` · ${pr.reps} reps` : ''}`,
    !tested && pr.previous ? `prev ${pr.previous} lb` : null,
    pr.bodyweightRatio ? `${pr.bodyweightRatio}× bodyweight` : null,
  ]
    .filter(Boolean)
    .join(' · ');
  return (
    <Card style={s.prCard}>
      <View style={s.rowBetween}>
        <Text style={[s.prLift, { flex: 1 }]} numberOfLines={1}>
          {pr.name} <Text style={s.prSuffix}>{tested ? '3RM' : 'Best'}</Text>
        </Text>
        <View style={s.prValue}>
          <Text style={s.prNum}>{value}</Text>
          <Text style={s.prUnit}>lb</Text>
          {pr.trend === 'up' ? <TrendUpMd width={17} height={17} /> : <ArrowRightMd width={17} height={17} />}
        </View>
      </View>
      <Text style={s.prMeta}>{meta}</Text>
      <View style={s.tierRow}>
        {TIERS.map((_, i) => (
          <View key={i} style={[s.tierSeg, { backgroundColor: colors.chip }]} />
        ))}
      </View>
      <View style={s.locked}>
        <LockSm width={14} height={14} />
        <Text style={s.lockedText}>Ranking locked</Text>
      </View>
    </Card>
  );
}

function Metrics({ overview, onLog, onAdd }: { overview: ProgressOverview | null; onLog: (metric?: string) => void; onAdd: () => void }) {
  const { entries, defs, metricError, clearMetricError, metricsPending } = useProgress();
  const recent = overview?.history.recent ?? [];
  const insight = insightFrom(entries, defs, (since) => recent.filter((r) => r.date >= since).length);
  const capped = insight && recent.length >= 20 && recent[recent.length - 1].date >= insight.since;

  return (
    <>
      {metricError ? (
        <Pressable onPress={clearMetricError} style={{ paddingBottom: 10 }}>
          <FormError message={`A metric wasn’t saved: ${metricError}. Tap to dismiss.`} />
        </Pressable>
      ) : null}
      {metricsPending ? <Text style={[s.caption, { paddingBottom: 10 }]}>{`${metricsPending} change${metricsPending === 1 ? '' : 's'} waiting to be sent.`}</Text> : null}
      <GlowCard style={s.insight}>
        <IconTile size={40} radius={12}>
          <TrendGold width={20} height={20} />
        </IconTile>
        <View style={{ flex: 1 }}>
          <Text style={s.eyebrow}>Training insight</Text>
          {insight ? (
            <Text style={s.insightText}>
              {insight.def.name} {insight.def.lowerIsBetter ? 'is down' : 'is up'}{' '}
              <Text style={{ fontFamily: fonts.bold }}>
                {insight.change > 0 ? '+' : ''}
                {Math.round(insight.change * 100) / 100} {insight.def.unit}
              </Text>{' '}
              since {shortDate(insight.since)}, over {insight.workouts}
              {capped ? '+' : ''} workout{insight.workouts === 1 ? '' : 's'}.
            </Text>
          ) : (
            <Text style={s.insightText}>Log a metric twice (say, a month apart) to see how your training is moving it.</Text>
          )}
        </View>
      </GlowCard>

      <Card style={{ paddingHorizontal: 16, marginTop: 12 }}>
        {defs.map((m, i) => {
          const list = entries.filter((e) => e.metric === m.id);
          const last = list[list.length - 1];
          const values = list.map((e) => e.value);
          const trend = trendOf(m, values);
          const TrendIcon = trend === 'up' ? TrendUp18 : trend === 'down' ? TrendDown18 : ArrowRight18;
          return (
            <Pressable key={m.id} style={[s.metricRow, i > 0 && s.divided]} onPress={() => onLog(m.id)}>
              <View style={{ flex: 1 }}>
                <Text style={s.metricName}>{m.name}</Text>
                <Text style={[s.metricSub, !last && { color: colors.textFaint }]}>
                  {last ? `${last.value} ${m.unit} · ${shortDate(last.date)}` : 'No entries yet'}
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
        <View style={{ paddingTop: 10 }}>
          <OutlineButton label="Add your own metric" onPress={onAdd} />
        </View>
      </View>
    </>
  );
}

function Stats({ overview }: { overview: ProgressOverview }) {
  const [range, setRange] = useState<'week' | 'month' | 'all'>('month');
  const data: RangeStats = overview.stats[range];
  const label = { week: 'THIS WEEK', month: 'THIS MONTH', all: 'ALL TIME' }[range];
  const pct = data.consistency;
  const streak = overview.stats.streakWeeks;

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
            <Ring progress={(pct ?? 0) / 100} />
          </View>
          <Text style={s.ringValue}>
            {pct ?? '—'}
            {pct != null ? <Text style={s.ringPct}>%</Text> : null}
          </Text>
          <Text style={s.ringLabel}>{label}</Text>
        </View>
        <Text style={s.statTitle}>Consistency</Text>
        <Text style={s.statSub}>
          {data.planned
            ? `${data.counted} of ${data.planned} training days completed`
            : 'Finish a workout to start your consistency score.'}
        </Text>
      </Card>
      <View style={{ flexDirection: 'row', gap: 12, paddingTop: 12 }}>
        <StatTile icon={<DumbbellGold width={18} height={18} />} value={String(data.workouts)} label="Workouts" />
        <StatTile icon={<LayersGold width={18} height={18} />} value={data.volume.toLocaleString('en-US')} label="Volume (lb)" />
      </View>
      <Card style={{ marginTop: 12, paddingHorizontal: 16, paddingVertical: 4 }}>
        <View style={s.statRow}>
          <View style={s.statRowLeft}>
            <Trophy17 width={17} height={17} />
            <Text style={s.statRowText}>All-time workouts</Text>
          </View>
          <Text style={s.statRowValue}>{overview.stats.all.workouts}</Text>
        </View>
        <View style={[s.statRow, s.divided]}>
          <View style={s.statRowLeft}>
            <Flame17 width={17} height={17} />
            <Text style={s.statRowText}>Current streak</Text>
          </View>
          <Text style={s.statRowValue}>
            {streak} week{streak === 1 ? '' : 's'}
          </Text>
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

/**
 * The chart starts at the first month the lift was logged (nothing is drawn for
 * months before it); a later month without it keeps the last best.
 */
function trendFrom(monthly: (number | null)[], months: string[]) {
  const start = Math.max(0, monthly.findIndex((v) => v != null));
  let last = monthly[start] ?? 0;
  const values = monthly.slice(start).map((v) => (last = v ?? last));
  return { values, months: months.slice(start), monthly: monthly.slice(start) };
}

function History({ overview }: { overview: ProgressOverview }) {
  const weekly = overview.history.weekly;
  const lifts = overview.prs.filter((p) => p.monthly.some((v) => v != null)).slice(0, 3);
  const [liftKey, setLiftKey] = useState<string | null>(null);
  const lift = lifts.find((l) => l.key === liftKey) ?? lifts[0];
  const [width, setWidth] = useState(310);
  const [showAll, setShowAll] = useState(false);
  const months = Array.from({ length: 6 }, (_, i) => {
    const d = parseKey(overview.today);
    d.setDate(1);
    d.setMonth(d.getMonth() - 5 + i);
    return d.toLocaleDateString('en-US', { month: 'short' });
  });
  const trend = lift ? trendFrom(lift.monthly, months) : null;
  const recent = overview.history.recent.slice(0, showAll ? 20 : 3);

  return (
    <View style={{ gap: 12 }}>
      <Card style={s.histCard}>
        <View style={s.rowBetween}>
          <Text style={s.cardTitle}>Workouts per week</Text>
          <Text style={s.caption}>Last 8 weeks</Text>
        </View>
        <View style={{ paddingTop: 10 }}>
          <Bars values={weekly.map((w) => w.workouts)} />
        </View>
        <View style={[s.rowBetween, { paddingTop: 4 }]}>
          <Text style={s.caption}>{shortDate(weekly[0].weekOf)}</Text>
          <Text style={[s.caption, { fontFamily: fonts.bold, color: colors.gold }]}>This week · {weekly[weekly.length - 1].workouts}</Text>
        </View>
      </Card>

      <Card style={s.histCard}>
        <View style={s.rowBetween}>
          <Text style={s.cardTitle}>Monthly PR trend</Text>
        </View>
        {lift ? (
          <>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, paddingTop: 10 }}>
              {lifts.map((l) =>
                l.key === lift.key ? (
                  <LinearGradient key={l.key} {...goldDiagonal} style={[s.miniChip, { borderColor: colors.gold }]}>
                    <Text style={[s.smallChipText, { fontFamily: fonts.extrabold, color: colors.bg }]} numberOfLines={1}>
                      {l.name}
                    </Text>
                  </LinearGradient>
                ) : (
                  <Pressable key={l.key} style={s.miniChip} onPress={() => setLiftKey(l.key)}>
                    <Text style={s.smallChipText} numberOfLines={1}>
                      {l.name}
                    </Text>
                  </Pressable>
                ),
              )}
            </View>
            {trend && trend.values.length > 1 ? (
              <>
                <View style={{ paddingTop: 12 }} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
                  <TrendLine values={trend.values} width={width} />
                </View>
                <View style={[s.rowBetween, { paddingTop: 4 }]}>
                  {trend.months.map((m, i) => (
                    <View key={`${m}${i}`} style={{ alignItems: 'center' }}>
                      <Text style={s.caption}>{m}</Text>
                      <Text style={[s.caption, trend.monthly[i] != null && { fontFamily: fonts.bold, color: colors.text }]}>{trend.monthly[i] ?? '–'}</Text>
                    </View>
                  ))}
                </View>
                <Text style={[s.caption, { paddingTop: 6 }]}>{`Best ${lift.name} each month, lb.`}</Text>
              </>
            ) : (
              // One month so far: a line would say nothing.
              <View style={{ paddingTop: 14, paddingBottom: 4 }}>
                <Text style={s.prNum}>{`${trend?.values[0] ?? lift.weight} lb`}</Text>
                <Text style={s.caption}>{`Best ${lift.name} in ${trend?.months[0] ?? ''}. The trend line starts once you log it in another month.`}</Text>
              </View>
            )}
          </>
        ) : (
          <Text style={[s.caption, { paddingTop: 10 }]}>Your best lift each month shows here once you log weights.</Text>
        )}
      </Card>

      <Card style={[s.histCard, { paddingTop: 12, paddingBottom: 4 }]}>
        <View style={s.rowBetween}>
          <Text style={s.cardTitle}>Recent sessions</Text>
          {overview.history.recent.length > 3 ? <LinkText onPress={() => setShowAll((v) => !v)}>{showAll ? 'Show less' : 'See all'}</LinkText> : null}
        </View>
        {!recent.length ? <Text style={[s.caption, { paddingVertical: 12 }]}>Finished workouts show up here.</Text> : null}
        {recent.map((sess, i) => (
          <View key={`${sess.date}${i}`} style={[s.session, i > 0 && s.divided]}>
            <Text style={[s.sessionText, { flex: 1 }]} numberOfLines={1}>
              {parseKey(sess.date).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })} ·{' '}
              <Text style={{ color: colors.text }}>{sess.title}</Text>
              {sess.prs ? <Text style={{ color: colors.gold }}>{` · ${sess.prs} PR${sess.prs === 1 ? '' : 's'}`}</Text> : null}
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
