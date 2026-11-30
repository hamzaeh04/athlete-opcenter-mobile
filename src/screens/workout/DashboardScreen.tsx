import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { CompositeScreenProps } from '@react-navigation/native';
import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';

import type { MainTabParamList, RootStackParamList } from '../../navigation/types';
import { colors, fonts, goldDiagonal, radii } from '../../theme';
import { Card, GlowCard, GoldButton, LinkText } from '../../components/app';
import { SPORTS, SportId, useOnboarding } from '../../state/onboarding';
import { phaseLabel, TODAY, TOTAL_EXERCISES, useWorkout } from '../../state/workout';
import { dateKey, EVENT_TYPES, parseKey, sortByStart, useCalendar } from '../../state/calendar';
import type { IconComponent } from '../../assets/icons';
import {
  ArmCare,
  CatCooldown,
  CatSpeed,
  CatStrength,
  CatWarmup,
  ChipBaseballActive,
  ClockXs,
  DumbbellSm,
  PlayDark,
  Settings,
  TrendFlat,
  TrendUp,
  Trophy,
  TrophySm,
} from '../../assets/icons';

type Props = CompositeScreenProps<BottomTabScreenProps<MainTabParamList, 'Home'>, NativeStackScreenProps<RootStackParamList>>;


const CATEGORIES: { label: string; icon: IconComponent }[] = [
  { label: 'Warmup', icon: CatWarmup },
  { label: 'Strength', icon: CatStrength },
  { label: 'Speed & Agility', icon: CatSpeed },
  { label: 'Cooldown', icon: CatCooldown },
];

// Sample data until the nutrition API exists.
const MEALS = [
  { slot: 'PRE', meal: 'Oatmeal + banana', when: '1–2 hrs before' },
  { slot: 'POST', meal: 'Chicken rice bowl', when: 'Within 30 min' },
  { slot: 'DINNER', meal: 'Salmon + sweet potato', when: 'Evening' },
];

function greeting(d: Date) {
  const h = d.getHours();
  return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
}

export default function DashboardScreen({ navigation }: Props) {
  const { state: profile } = useOnboarding();
  const { state: workout } = useWorkout();
  const sports: SportId[] = profile.sports.length ? profile.sports : ['baseball', 'soccer'];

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
  const throwsBall = sports.includes('baseball') || sports.includes('softball');

  // Today's first event plus the next upcoming game, from the calendar.
  const { events: allEvents } = useCalendar();
  const todayKey = dateKey(now);
  const todays = allEvents.filter((e) => e.date === todayKey && !e.planId).sort(sortByStart);
  const nextGame = allEvents.filter((e) => e.type === 'game' && e.date > todayKey).sort((a, b) => a.date.localeCompare(b.date))[0];
  const EVENTS = [
    ...todays.slice(0, 1).map((e) => ({ color: EVENT_TYPES[e.type].color, title: `${EVENT_TYPES[e.type].label} · ${e.start}`, when: undefined as string | undefined })),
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
      <ScrollView contentContainerStyle={s.body} showsVerticalScrollIndicator={false}>
        <View style={s.top}>
          <View style={{ flex: 1 }}>
            <Text style={s.date}>{now.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}</Text>
            <Text style={s.hello} numberOfLines={1}>
              {greeting(now)}, {firstName}
            </Text>
          </View>
          <Pressable style={s.settings} onPress={() => navigation.navigate('Settings')} accessibilityLabel="Settings">
            <Settings width={20} height={20} />
          </Pressable>
          <Pressable onPress={() => navigation.navigate('EditProfile')} accessibilityLabel="Profile">
            <LinearGradient {...goldDiagonal} style={s.avatar}>
              <Text style={s.avatarText}>{initials}</Text>
            </LinearGradient>
          </Pressable>
        </View>

        <View style={s.chips}>
          <LinearGradient {...goldDiagonal} style={[s.chip, { borderColor: colors.gold }]}>
            <ChipBaseballActive width={16} height={16} tintColor={colors.bg} />
            <Text style={[s.chipText, s.chipTextOn]}>{SPORTS.baseball.name}</Text>
          </LinearGradient>
        </View>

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
              {EVENTS.map((e) => (
                <View key={e.title} style={s.event}>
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
          <View style={s.rowBetween}>
            <Text style={s.eyebrow}>Today's workout</Text>
            <Text style={s.meta}>
              {phaseLabel(workout.phase)} · {workout.equipment === 'full' ? 'Full Gym' : workout.equipment === 'home' ? 'Home Gym' : 'Bodyweight'}
            </Text>
          </View>
          <Text style={s.workoutTitle}>{TODAY.title}</Text>
          <View style={s.stats}>
            <View style={s.stat}>
              <DumbbellSm width={15} height={15} />
              <Text style={s.statText}>{TOTAL_EXERCISES} exercises</Text>
            </View>
            <View style={s.stat}>
              <ClockXs width={15} height={15} />
              <Text style={s.statText}>~{TODAY.estMinutes} min</Text>
            </View>
          </View>
          <View style={s.cats}>
            {CATEGORIES.map(({ label, icon: Icon }) => (
              <View key={label} style={s.cat}>
                <Icon width={13} height={13} />
                <Text style={s.catText}>{label}</Text>
              </View>
            ))}
          </View>
          {throwsBall ? (
            <Pressable style={s.armCare} onPress={() => navigation.navigate('ArmCare')}>
              <ArmCare width={17} height={17} />
              <Text style={s.armText}>Arm care day — pre-activity protocol</Text>
              <Text style={s.armView}>View</Text>
            </Pressable>
          ) : null}
          <View style={s.ctaRow}>
            <GoldButton label="START" icon={PlayDark} style={{ flex: 191 }} onPress={() => navigation.navigate('Workout')} />
            <Pressable style={s.gameDay} onPress={() => navigation.navigate('GameDay')}>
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
              <Pressable key={m.slot} style={s.meal} onPress={() => navigation.navigate('NutritionTab')}>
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
              <Text style={s.cardTitle}>PR Board</Text>
            </View>
            <LinkText onPress={() => navigation.navigate('ProgressTab')}>All</LinkText>
          </View>
          <View style={{ paddingTop: 6 }}>
            {workout.prs.map((pr) => (
              <View key={pr.lift} style={s.prRow}>
                <Text style={s.prLift}>{pr.lift} 3RM</Text>
                <View style={s.prValue}>
                  <Text style={s.prNum}>{pr.value} lb</Text>
                  {pr.trend === 'up' ? <TrendUp width={15} height={15} /> : <TrendFlat width={15} height={15} />}
                </View>
              </View>
            ))}
          </View>
        </Card>
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  body: { paddingTop: 4, paddingHorizontal: 20, paddingBottom: 20, gap: 10 },
  section: { paddingHorizontal: 16, paddingVertical: 14 },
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
  prValue: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  prNum: { fontFamily: fonts.bold, fontSize: 14, color: colors.text },
});
