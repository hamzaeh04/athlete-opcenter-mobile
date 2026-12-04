import { useCallback, useEffect, useState } from 'react';
import { Alert, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useIsFocused, type CompositeScreenProps } from '@react-navigation/native';
import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';

import type { MainTabParamList, RootStackParamList } from '../../navigation/types';
import { colors, fonts, goldDiagonal, radii } from '../../theme';
import { Card, GlowCard, GoldButton, LinkText } from '../../components/app';
import { SPORTS, SportId, useOnboarding } from '../../state/onboarding';
import { useProgress } from '../../state/progress';
import { useSession } from '../../state/session';
import { useTraining } from '../../state/training';
import { dateKey, EVENT_TYPES, parseKey, sortByStart, useCalendar } from '../../state/calendar';
import type { IconComponent } from '../../assets/icons';
import { Skeleton } from '../../components/Skeleton';
import { animateLayout, haptic } from '../../ux/feedback';
import { canContinue, hasWork } from '../../sync/summary';
import { MissedDaySheet } from './MissedDaySheet';
import {
  ArmCare,
  CatCooldown,
  CatSpeed,
  CatStrength,
  CatWarmup,
  ChipBaseballActive,
  ChipSoccer,
  CheckGreenSm,
  ClockXs,
  DumbbellSm,
  PlayDark,
  Settings,
  Trophy,
  TrophySm,
} from '../../assets/icons';

type Props = CompositeScreenProps<BottomTabScreenProps<MainTabParamList, 'Home'>, NativeStackScreenProps<RootStackParamList>>;


const SECTION_ICONS: Record<string, IconComponent> = {
  warmup: CatWarmup,
  lift: CatStrength,
  speed: CatSpeed,
  cooldown: CatCooldown,
  mobility: CatWarmup,
  core: CatStrength,
};

const BLOCK_LABEL: Record<string, string> = {
  foundation: 'Foundation',
  strength: 'Strength',
  power: 'Power',
  deload: 'Deload',
  retest: '3RM Re-Test',
};


// Sample data until the nutrition API exists.
const MEALS = [
  { slot: 'PRE', meal: 'Oatmeal + banana', when: '1–2 hrs before' },
  { slot: 'POST', meal: 'Chicken rice bowl', when: 'Within 30 min' },
  { slot: 'DINNER', meal: 'Salmon + sweet potato', when: 'Evening' },
];

/** "Monday" for a YYYY-MM-DD date. */
function dayName(date: string) {
  return new Date(`${date}T12:00:00Z`).toLocaleDateString('en-US', { weekday: 'long', timeZone: 'UTC' });
}

function greeting(d: Date) {
  const h = d.getHours();
  return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
}

export default function DashboardScreen({ navigation }: Props) {
  const { state: profile } = useOnboarding();
  // The last 7 days' training volume, and 3RMs recorded lately, from finished workouts.
  const progress = useProgress();
  const days = progress.overview?.days ?? [];
  const recent3rm = progress.overview?.recentThreeRm ?? [];
  const session = useSession();
  const training = useTraining();
  const apiProfile = session.me?.profile;
  const sports: SportId[] = profile.sports;
  // The chip moves the moment it's tapped; the server catches up behind it.
  const [switchingTo, setSwitchingTo] = useState<SportId | null>(null);
  const activeSport = (switchingTo ?? apiProfile?.activeSport ?? sports[0] ?? 'baseball') as SportId;
  // While the sport switches, the card shows a placeholder instead of the old sport's workout.
  const todayDay = switchingTo ? undefined : training.days[training.today];
  const plan = todayDay?.session?.plan ?? todayDay?.plan ?? null;
  const exerciseCount = plan?.sections.reduce((n, sec) => n + sec.items.length, 0) ?? 0;
  // Opened but never trained counts as not started.
  const inProgress = todayDay?.session?.status === 'in_progress' && hasWork(todayDay.session);
  const completed = todayDay?.session?.status === 'completed';
  // Finished today with exercises left: it can be continued until midnight ("Resume" once continuing).
  const continuable = canContinue(todayDay?.session, training.today);
  // Still being continued (even with everything now ticked): it needs "Finish workout" again.
  const continuing = todayDay?.session?.status === 'completed' && !!todayDay.session.resumedAt;

  // Today's workout: the provider caches it, and reloads it when the active sport changes.
  const { load, today } = training;
  const savedSport = apiProfile?.activeSport;
  useEffect(() => {
    load(today).catch(() => undefined);
  }, [load, today, savedSport]);

  const [refreshing, setRefreshing] = useState(false);
  const refresh = useCallback(async () => {
    setRefreshing(true);
    await load(today).catch(() => undefined);
    setRefreshing(false);
  }, [load, today]);

  const switchSport = (id: SportId) => {
    if (id === activeSport) return;
    if (inProgress) {
      // Today's session keeps the sport it started with; say so rather than look like nothing happened.
      Alert.alert(
        `Switch to ${SPORTS[id].name}?`,
        `You've started today's ${SPORTS[activeSport].name} workout. It stays as it is; ${SPORTS[id].name} applies from your next workout.`,
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Switch', onPress: () => applySport(id) },
        ],
      );
      return;
    }
    applySport(id);
  };

  const applySport = (id: SportId) => {
    haptic.select();
    animateLayout();
    setSwitchingTo(id);
    session
      .updateProfile({ activeSport: id })
      .then(() => load(today))
      .catch(() => haptic.error())
      .finally(() => {
        animateLayout();
        setSwitchingTo(null);
      });
  };

  // Yesterday's lift day, missed or unfinished: offered once, as a pop-up, while Home is on screen.
  const focused = useIsFocused();
  // Back on Home (e.g. after finishing a workout): fresh records.
  const { refresh: refreshProgress } = progress;
  useEffect(() => {
    if (focused) refreshProgress();
  }, [focused, refreshProgress]);
  const missed = training.days[training.today]?.missed ?? null;

  // Yesterday's unfinished workout, and older ones the server saved as they stood.
  const unfinished = training.days[training.today]?.unfinished ?? null;
  const autoClosed = training.days[training.today]?.autoClosed ?? [];
  const [note, setNote] = useState<string | null>(null);
  const [savingOld, setSavingOld] = useState(false);

  const saveUnfinished = async () => {
    if (!unfinished) return;
    setSavingOld(true);
    try {
      await training.load(unfinished.date).catch(() => undefined); // the full session, not just the summary
      const summary = await training.complete(unfinished.date);
      haptic.success();
      animateLayout();
      setNote(`${dayName(unfinished.date)}’s workout saved${summary ? ` · ${summary.sets} sets` : ''}.`);
      await load(today).catch(() => undefined);
    } finally {
      setSavingOld(false);
    }
  };

  const discardUnfinished = () => {
    if (!unfinished) return;
    Alert.alert(`Discard ${dayName(unfinished.date)}’s workout?`, `The ${unfinished.sets} set(s) you logged won’t be saved. This can’t be undone.`, [
      { text: 'Keep it', style: 'cancel' },
      {
        text: 'Discard',
        style: 'destructive',
        onPress: () => {
          haptic.medium();
          animateLayout();
          training.discard(unfinished.date);
        },
      },
    ]);
  };

  const now = new Date();
  const firstName = profile.name.trim().split(/\s+/)[0] || 'Athlete';
  const initials =
    profile.name
      .trim()
      .split(/\s+/)
      .map((p) => p[0])
      .join('')
      .slice(0, 2)
      .toUpperCase() || 'A';
  const throwsBall = activeSport === 'baseball' || activeSport === 'softball';

  // Today's first event plus the next upcoming game, from the calendar.
  const { events: allEvents } = useCalendar();
  const todayKey = dateKey(now);
  const todays = allEvents.filter((e) => e.date === todayKey).sort(sortByStart);
  const nextGame = allEvents.filter((e) => e.type === 'game' && e.date > todayKey).sort((a, b) => a.date.localeCompare(b.date))[0];
  const EVENTS = [
    ...todays.slice(0, 2).map((e) => ({ color: EVENT_TYPES[e.type].color, title: `${e.title} · ${e.start}`, when: undefined as string | undefined })),
    ...(nextGame
      ? [
          {
            color: EVENT_TYPES.game.color,
            title: `${nextGame.title} · `,
            when: `${parseKey(nextGame.date).toLocaleDateString('en-US', { weekday: 'short' })} ${nextGame.start}`,
          },
        ]
      : []),
  ];

  return (
    <SafeAreaView style={s.screen} edges={['top', 'left', 'right']}>
      <ScrollView
        contentContainerStyle={s.body}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.gold} colors={[colors.gold]} progressBackgroundColor={colors.surface} />}
      >
        <View style={s.top}>
          <View style={{ flex: 1 }}>
            <Text style={s.date}>{now.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}</Text>
            <Text style={s.hello} numberOfLines={1}>
              {greeting(now)}, {firstName}
            </Text>
          </View>
          <Pressable style={({ pressed }) => [s.settings, pressed && s.pressed]} onPress={() => navigation.navigate('Settings')} accessibilityLabel="Settings">
            <Settings width={20} height={20} />
          </Pressable>
          <Pressable onPress={() => navigation.navigate('EditProfile')} accessibilityLabel="Profile" style={({ pressed }) => pressed && s.pressed}>
            <LinearGradient {...goldDiagonal} style={s.avatar}>
              <Text style={s.avatarText}>{initials}</Text>
            </LinearGradient>
          </Pressable>
        </View>

        {!training.online ? (
          <View style={s.offline}>
            <View style={s.offlineDot} />
            <Text style={s.offlineText}>
              Offline · showing your saved plan{training.pending ? ` · ${training.pending} change(s) to sync` : ''}
            </Text>
          </View>
        ) : null}

        {unfinished && !savingOld ? (
          <Card style={[s.section, { borderColor: colors.goldBorder }]}>
            <Text style={s.eyebrow}>Unfinished workout</Text>
            <Text style={[s.cardTitle, { paddingTop: 6 }]}>
              {dayName(unfinished.date)} · {unfinished.bonus ? 'Bonus Mobility' : unfinished.title}
            </Text>
            <Text style={[s.statText, { paddingTop: 4 }]}>
              {unfinished.finished} of {unfinished.total} exercises done{unfinished.sets ? ` · ${unfinished.sets} sets logged` : ''}
            </Text>
            <View style={s.ctaRow}>
              <GoldButton label="Resume" icon={PlayDark} style={{ flex: 1 }} onPress={() => navigation.navigate('Workout', { date: unfinished.date })} />
              <Pressable style={({ pressed }) => [s.gameDay, { flex: 1 }, pressed && s.pressed]} onPress={saveUnfinished}>
                <Text style={s.gameDayText}>Save as is</Text>
              </Pressable>
            </View>
            <Pressable onPress={discardUnfinished} hitSlop={8} style={{ alignSelf: 'center', paddingTop: 12 }}>
              <Text style={[s.statText, { color: colors.textMuted }]}>Discard it</Text>
            </Pressable>
          </Card>
        ) : savingOld ? (
          <Card style={[s.section, { gap: 10 }]}>
            <Skeleton width="50%" height={16} />
            <Skeleton width="70%" />
          </Card>
        ) : null}

        {training.syncError ? (
          <Pressable onPress={training.clearSyncError} style={[s.note, { borderColor: colors.dangerText }]}>
            <Text style={s.noteText}>{`Part of your workout couldn’t be saved (${training.syncError}). Tap to dismiss.`}</Text>
          </Pressable>
        ) : null}

        {note || autoClosed.length ? (
          <View style={s.note}>
            <CheckGreenSm width={14} height={14} />
            <Text style={s.noteText}>
              {note ??
                (autoClosed.length === 1
                  ? `We saved your unfinished ${dayName(autoClosed[0].date)} workout (${autoClosed[0].sets} sets) as it was.`
                  : `We saved ${autoClosed.length} unfinished workouts as they were.`)}
            </Text>
            <Pressable
              hitSlop={10}
              accessibilityLabel="Dismiss"
              onPress={() => {
                animateLayout();
                setNote(null);
                training.dismissAutoClosed();
              }}
            >
              <Text style={[s.statText, { color: colors.textMuted }]}>✕</Text>
            </Pressable>
          </View>
        ) : null}

        {sports.length > 1 ? (
          <View style={s.chips}>
            {sports.map((id) => {
              const Icon = id === 'soccer' ? ChipSoccer : ChipBaseballActive;
              return id === activeSport ? (
                <LinearGradient key={id} {...goldDiagonal} style={[s.chip, { borderColor: colors.gold }]}>
                  <Icon width={16} height={16} tintColor={colors.bg} />
                  <Text style={[s.chipText, s.chipTextOn]}>{SPORTS[id].name}</Text>
                </LinearGradient>
              ) : (
                <Pressable
                  key={id}
                  style={({ pressed }) => [s.chip, { borderColor: colors.border }, pressed && s.pressed]}
                  onPress={() => switchSport(id)}
                  accessibilityRole="button"
                >
                  <Icon width={16} height={16} tintColor={colors.textSoft} />
                  <Text style={s.chipText}>{SPORTS[id].name}</Text>
                </Pressable>
              );
            })}
          </View>
        ) : null}

        <Card style={s.section}>
          <View style={s.rowBetween}>
            <Text style={s.cardTitle}>Calendar</Text>
            <LinkText onPress={() => navigation.navigate('CalendarTab')}>Open</LinkText>
          </View>
          <View style={s.calRow}>
            <View style={s.dayTile}>
              <Text style={s.dayNum}>{now.getDate()}</Text>
              <Text style={s.dayMon}>{now.toLocaleDateString('en-US', { month: 'short' }).toUpperCase()}</Text>
            </View>
            <View style={{ gap: 8 }}>
              {!EVENTS.length ? <Text style={[s.eventText, { color: colors.textMuted }]}>Nothing scheduled. Add games and practices in Calendar.</Text> : null}
              {EVENTS.map((e, i) => (
                <View key={`${e.title}${i}`} style={s.event}>
                  <View style={[s.dot, { backgroundColor: e.color }]} />
                  <Text style={s.eventText}>
                    {e.title}
                    {e.when ? <Text style={{ color: colors.textMuted }}>{e.when}</Text> : null}
                  </Text>
                </View>
              ))}
            </View>
          </View>
        </Card>

        <GlowCard style={s.section}>
          {/* Wraps on narrow phones: the phase line drops below rather than cutting the day off. */}
          <View style={[s.rowBetween, { flexWrap: 'wrap', columnGap: 8, rowGap: 4 }]}>
            <Text style={s.eyebrow}>{`${WEEKDAYS[parseKey(training.today).getDay()]} · Today’s workout`}</Text>
            <Text style={s.meta}>
              {BLOCK_LABEL[apiProfile?.program.currentBlock ?? 'foundation']}
            </Text>
          </View>
          {plan ? (
            <>
              <Text style={s.workoutTitle}>{plan.title}</Text>
              <View style={s.stats}>
                <View style={s.stat}>
                  <DumbbellSm width={15} height={15} />
                  <Text style={s.statText}>{exerciseCount} exercises</Text>
                </View>
                <View style={s.stat}>
                  <ClockXs width={15} height={15} />
                  <Text style={s.statText}>~{plan.minutes} min</Text>
                </View>
              </View>
              <View style={s.cats}>
                {plan.sections.map((sec) => {
                  const Icon = SECTION_ICONS[sec.key] ?? CatStrength;
                  return (
                    <View key={sec.key} style={s.cat}>
                      <Icon width={13} height={13} />
                      <Text style={s.catText}>{sec.title.charAt(0) + sec.title.slice(1).toLowerCase()}</Text>
                    </View>
                  );
                })}
              </View>
            </>
          ) : todayDay?.restDay ? (
            <>
              <Text style={s.workoutTitle}>Rest day</Text>
              <Text style={[s.statText, { paddingTop: 6 }]}>Recover today. A bonus mobility session is there if you want to move.</Text>
            </>
          ) : todayDay ? (
            <Text style={[s.statText, { paddingTop: 8 }]}>Workout unavailable offline. Pull down to retry.</Text>
          ) : (
            <View style={{ gap: 10, paddingTop: 10 }} accessibilityLabel="Loading today’s workout">
              <Skeleton width="60%" height={22} />
              <Skeleton width="40%" />
              <View style={{ flexDirection: 'row', gap: 6 }}>
                <Skeleton width={80} height={30} radius={15} />
                <Skeleton width={80} height={30} radius={15} />
                <Skeleton width={80} height={30} radius={15} />
              </View>
            </View>
          )}
          {throwsBall && plan ? (
            <Pressable style={({ pressed }) => [s.armCare, pressed && s.pressed]} onPress={() => navigation.navigate('ArmCare')}>
              <ArmCare width={17} height={17} />
              <Text style={s.armText}>Arm care day — pre-activity protocol</Text>
              <Text style={s.armView}>View</Text>
            </Pressable>
          ) : null}
          <View style={s.ctaRow}>
            <GoldButton
              testID="home-workout-button"
              label={continuing ? 'RESUME' : continuable ? 'REVIEW / CONTINUE' : completed ? 'REVIEW' : inProgress ? 'RESUME' : todayDay?.restDay && !plan ? 'BONUS' : 'START'}
              icon={PlayDark}
              style={{ flex: 191 }}
              onPress={() => navigation.navigate('Workout', todayDay?.restDay && !plan ? { bonus: true } : undefined)}
            />
            <Pressable style={({ pressed }) => [s.gameDay, pressed && s.pressed]} onPress={() => navigation.navigate('GameDay')}>
              <TrophySm width={16} height={16} />
              <Text style={s.gameDayText}>Game Day</Text>
            </Pressable>
          </View>
        </GlowCard>

        <Card style={s.section}>
          <View style={s.rowBetween}>
            <Text style={s.cardTitle}>
              Nutrition · <Text style={{ color: colors.gold }}>Strength day</Text>
            </Text>
            <LinkText onPress={() => navigation.navigate('NutritionTab')}>All</LinkText>
          </View>
          <View style={s.meals}>
            {MEALS.map((m) => (
              <Pressable key={m.slot} style={({ pressed }) => [s.meal, pressed && s.pressed]} onPress={() => navigation.navigate('NutritionTab')}>
                <Text style={s.mealSlot}>{m.slot}</Text>
                <Text style={s.mealName}>{m.meal}</Text>
                <Text style={s.mealWhen}>{m.when}</Text>
              </Pressable>
            ))}
          </View>
        </Card>

        <Card style={s.section}>
          <View style={s.rowBetween}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Trophy width={18} height={18} />
              <Text style={s.cardTitle}>PR Board · Volume</Text>
            </View>
            <LinkText onPress={() => navigation.navigate('ProgressTab')}>All</LinkText>
          </View>
          <View style={{ paddingTop: 6 }}>
            {recent3rm.length ? (
              <View style={s.rmNote}>
                <Text style={s.rmBadgeText}>3RM</Text>
                <Text style={s.rmText} numberOfLines={2}>
                  {`New in the last 2 weeks: ${recent3rm.slice(0, 2).map((r) => `${r.name} ${r.weight} lb`).join(', ')}${recent3rm.length > 2 ? ` +${recent3rm.length - 2} more` : ''}`}
                </Text>
              </View>
            ) : null}
            {!days.length ? <Text style={[s.prLift, { color: colors.textMuted }]}>{progress.loading ? 'Loading your volume…' : 'Finish a workout to see your daily volume here.'}</Text> : null}
            {days.map((d, i) => (
              <View key={d.date} style={s.prRow}>
                <Text style={[s.prLift, { flex: 1 }]} numberOfLines={1}>
                  {i === 0 ? 'Today' : parseKey(d.date).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}
                </Text>
                {d.threeRm.length ? (
                  <View style={s.rmBadge}>
                    <Text style={s.rmBadgeText}>3RM</Text>
                  </View>
                ) : null}
                <Text style={d.volume ? s.prNum : s.rest}>{d.volume ? `${d.volume.toLocaleString('en-US')} lb` : d.workouts ? 'Done · no weights' : 'No workout'}</Text>
              </View>
            ))}
          </View>
        </Card>
      </ScrollView>
      {missed && focused ? (
        <MissedDaySheet
          missed={missed}
          onAdd={(items) => {
            haptic.success();
            training.answerMissed(missed, items);
            setNote(`Added ${items.length} exercise${items.length === 1 ? '' : 's'} from ${dayName(missed.date)} to today’s workout.`);
          }}
          onCancel={() => training.answerMissed(missed, [])}
          onResume={
            missed.started
              ? () => {
                  training.answerMissed(missed, []);
                  navigation.navigate('Workout', { date: missed.date });
                }
              : undefined
          }
          // Just a look: the prompt is still there when they come back.
          onViewAll={() => navigation.navigate('Workout', { date: missed.date })}
        />
      ) : null}
    </SafeAreaView>
  );
}

const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

const s = StyleSheet.create({
  rest: { fontFamily: fonts.regular, fontSize: 13, color: colors.textHint },
  rmBadge: { paddingHorizontal: 7, paddingVertical: 1, marginRight: 8, borderRadius: 8, borderWidth: 1, borderColor: colors.gold, backgroundColor: colors.goldTint },
  rmBadgeText: { fontFamily: fonts.extrabold, fontSize: 10, letterSpacing: 0.5, color: colors.gold },
  rmNote: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingBottom: 6 },
  rmText: { flex: 1, fontFamily: fonts.regular, fontSize: 13, color: colors.textWarm },
  screen: { flex: 1, backgroundColor: colors.bg },
  body: { paddingTop: 4, paddingHorizontal: 20, paddingBottom: 20, gap: 10 },
  section: { paddingHorizontal: 16, paddingVertical: 14 },
  pressed: { opacity: 0.7 },
  offline: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: radii.md,
    backgroundColor: 'rgba(240,140,46,0.1)',
    borderWidth: 1,
    borderColor: 'rgba(240,140,46,0.35)',
  },
  note: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: radii.md,
    backgroundColor: 'rgba(52,199,89,0.08)',
    borderWidth: 1,
    borderColor: 'rgba(52,199,89,0.3)',
  },
  noteText: { flex: 1, fontFamily: fonts.regular, fontSize: 13, color: colors.textSoft },
  offlineDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: colors.warning },
  offlineText: { flex: 1, fontFamily: fonts.regular, fontSize: 13, color: colors.textWarm },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },

  top: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  date: { fontFamily: fonts.regular, fontSize: 14, color: colors.textMuted },
  hello: { fontFamily: fonts.extrabold, fontSize: 24, letterSpacing: -0.5, color: colors.text, paddingTop: 2 },
  settings: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.divider,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatar: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  avatarText: { fontFamily: fonts.black, fontSize: 17, color: colors.bg },

  chips: { flexDirection: 'row', gap: 8 },
  chip: { height: 38, flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 16, borderRadius: 19, borderWidth: 1 },
  chipText: { fontFamily: fonts.semibold, fontSize: 14, color: colors.textSoft },
  chipTextOn: { fontFamily: fonts.extrabold, color: colors.bg },

  cardTitle: { fontFamily: fonts.extrabold, fontSize: 16, color: colors.text },
  calRow: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingTop: 10 },
  dayTile: {
    width: 52,
    height: 52,
    borderRadius: 14,
    backgroundColor: colors.goldTint,
    borderWidth: 1,
    borderColor: 'rgba(212,160,23,0.3)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayNum: { fontFamily: fonts.black, fontSize: 22, lineHeight: 24, color: colors.gold },
  dayMon: { fontFamily: fonts.extrabold, fontSize: 10, letterSpacing: 1.5, color: colors.gold },
  event: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  eventText: { fontFamily: fonts.regular, fontSize: 14, color: colors.text },

  eyebrow: { fontFamily: fonts.extrabold, fontSize: 11, letterSpacing: 1.8, textTransform: 'uppercase', color: colors.gold },
  meta: { fontFamily: fonts.regular, fontSize: 12, color: colors.textWarm },
  workoutTitle: { fontFamily: fonts.extrabold, fontSize: 21, letterSpacing: -0.3, color: colors.gold, paddingTop: 6 },
  stats: { flexDirection: 'row', gap: 14, paddingTop: 6 },
  stat: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  statText: { fontFamily: fonts.regular, fontSize: 13, color: colors.textWarm },
  cats: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, paddingTop: 10 },
  cat: {
    height: 30,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    borderRadius: 19,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  catText: { fontFamily: fonts.semibold, fontSize: 12, color: colors.textSoft },
  armCare: {
    marginTop: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: radii.md,
    backgroundColor: 'rgba(10,10,15,0.55)',
    borderWidth: 1,
    borderColor: 'rgba(212,160,23,0.2)',
  },
  armText: { flex: 1, fontFamily: fonts.regular, fontSize: 13, color: colors.gold },
  armView: { fontFamily: fonts.bold, fontSize: 13, color: colors.gold },
  ctaRow: { flexDirection: 'row', gap: 10, paddingTop: 12 },
  gameDay: {
    flex: 112,
    height: 44,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  gameDayText: { fontFamily: fonts.extrabold, fontSize: 14, letterSpacing: 0.2, color: colors.text },

  meals: { flexDirection: 'row', gap: 8, paddingTop: 10 },
  meal: { flex: 1, padding: 10, borderRadius: radii.md, backgroundColor: colors.tile },
  mealSlot: { fontFamily: fonts.extrabold, fontSize: 10, letterSpacing: 1.2, color: colors.gold },
  mealName: { fontFamily: fonts.regular, fontSize: 12, lineHeight: 15, color: colors.text, paddingTop: 4 },
  mealWhen: { fontFamily: fonts.regular, fontSize: 10, color: colors.textDim, paddingTop: 3 },

  prRow: { height: 34, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  prLift: { fontFamily: fonts.regular, fontSize: 14, color: colors.textMuted },
  prNum: { fontFamily: fonts.bold, fontSize: 14, color: colors.text },
});
