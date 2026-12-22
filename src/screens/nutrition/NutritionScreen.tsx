import { useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';
import type { CompositeScreenProps } from '@react-navigation/native';
import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';

import type { MainTabParamList, RootStackParamList } from '../../navigation/types';
import { fonts, goldHorizontal, radii, makeStyles, useTheme, type Palette } from '../../theme';
import { PrimaryButton } from '../../components/ui';
import { Card, GlowCard } from '../../components/app';
import { GOAL_LABEL, useOnboarding } from '../../state/onboarding';
import { fmtServings, GuideMeal, macroLine, Slot, SLOTS, useNutrition } from '../../state/nutrition';
import { EVENT_TYPES, sortByStart, useCalendar } from '../../state/calendar';
import { useTraining } from '../../state/training';
import type { IconComponent } from '../../assets/icons';
import { Bolt17, BoltXs, CheckGreenMd, ChevronDownXs, ClockGold, CloseSm, ForkGold, ForkWhite, PlusDark, PlusGoldXs, SunGold } from '../../assets/icons';

type Props = CompositeScreenProps<BottomTabScreenProps<MainTabParamList, 'NutritionTab'>, NativeStackScreenProps<RootStackParamList>>;

type Tab = 'guide' | 'log' | 'timing';
const TABS: { id: Tab; label: string }[] = [
  { id: 'guide', label: 'Meal Guide' },
  { id: 'log', label: "Today's Log" },
  { id: 'timing', label: 'Timing' },
];

const SLOT_ICON: Partial<Record<Slot, IconComponent>> = { breakfast: SunGold, lunch: ForkGold, pre: Bolt17, post: Bolt17, dinner: ForkGold, snack: ForkGold };

export default function NutritionScreen({ navigation, route }: Props) {
  const s = useStyles();
  const [tab, setTab] = useState<Tab>(route.params?.tab ?? 'guide');
  // A link to a specific tab (e.g. "View PR Board") switches to it, once per new link.
  const linkedTab = route.params?.tab;
  const [seenTab, setSeenTab] = useState(linkedTab);
  if (linkedTab !== seenTab) {
    setSeenTab(linkedTab);
    if (linkedTab) setTab(linkedTab);
  }

  return (
    <SafeAreaView style={s.screen} edges={['top', 'left', 'right']}>
      <View style={s.header}>
        <Text style={s.headerTitle}>Nutrition</Text>
      </View>
      <View style={s.tabs}>
        {TABS.map((t) => {
          const on = t.id === tab;
          return (
            <Pressable key={t.id} onPress={() => setTab(t.id)} style={[s.tab, on && s.tabOn]}>
              <Text style={[s.tabText, on && s.tabTextOn]}>{t.label}</Text>
            </Pressable>
          );
        })}
      </View>
      <ScrollView contentContainerStyle={s.body} showsVerticalScrollIndicator={false}>
        {tab === 'guide' ? (
          <Guide
            onLogged={() => setTab('log')}
            onOpen={(m) => navigation.navigate('Recipe', { recipeId: m.recipeId, slot: m.slot, servings: m.servings, name: m.name })}
          />
        ) : null}
        {tab === 'log' ? <TodayLog onAdd={() => navigation.navigate('AddFood')} /> : null}
        {tab === 'timing' ? <Timing /> : null}
      </ScrollView>
    </SafeAreaView>
  );
}

function Guide({ onLogged, onOpen }: { onLogged: () => void; onOpen: (m: GuideMeal) => void }) {
  const { colors } = useTheme();
  const s = useStyles();
  const { state: profile } = useOnboarding();
  const { log, add, guide, targets, dayType } = useNutrition();
  const [expanded, setExpanded] = useState(false);
  // Logged from the card or the recipe screen (which adds the portion to the name).
  const isLogged = (m: GuideMeal) => log.some((l) => l.slot === m.slot && l.name.startsWith(m.name));
  // Workout-related meals first; breakfast and lunch tuck under the fold.
  const primary = guide.filter((m) => m.slot === 'pre' || m.slot === 'post' || m.slot === 'dinner');
  const rest = guide.filter((m) => !primary.includes(m));

  return (
    <>
      <View style={s.guideHead}>
        <Text style={s.guideTitle}>
          Today · <Text style={{ color: colors.gold }}>{dayType === 'rest' ? 'Rest day' : dayType === 'speed' ? 'Speed day' : 'Strength day'}</Text>
        </Text>
        <View style={s.goalBadge}>
          <BoltXs width={12} height={12} />
          <Text style={s.goalBadgeText}>{GOAL_LABEL[profile.goal]}</Text>
        </View>
      </View>

      <Card style={s.targets}>
        <Target value={targets.kcal.toLocaleString('en-US')} label="kcal" color={colors.text} />
        <Target value={`${targets.p} g`} label="Protein" color={colors.gold} />
        <Target value={`${targets.c} g`} label="Carbs" color={colors.info} />
        <Target value={`${targets.f} g`} label="Fat" color={colors.warning} />
      </Card>

      {[...primary, ...(expanded ? rest : [])].map((m) => {
        const logged = isLogged(m);
        return (
          <Card key={m.slot} style={s.meal}>
            <Pressable onPress={() => onOpen(m)} accessibilityRole="button" accessibilityLabel={`${m.name} recipe`}>
              <MealTile tint={m.tint} image={m.image} />
            </Pressable>
            <View style={{ flex: 1 }}>
              <Text style={s.mealSlot}>
                {SLOTS.find((x) => x.id === m.slot)?.label}
              </Text>
              <Pressable onPress={() => onOpen(m)} hitSlop={4}>
                <Text style={s.mealName}>{m.name}</Text>
              </Pressable>
              <Text style={s.mealMacros}>
                {m.servings !== 1 ? `${fmtServings(m.servings)} · ` : ''}
                {m.kcal} kcal · {macroLine(m)}
              </Text>
              {m.sourceName ? <Text style={s.credit}>by {m.sourceName}</Text> : null}
              <Pressable onPress={() => onOpen(m)} hitSlop={8} accessibilityRole="button">
                <Text style={s.recipeLink}>View recipe & ingredients</Text>
              </Pressable>
              {logged ? (
                <View style={s.logged}>
                  <CheckGreenMd width={16} height={16} />
                  <Text style={s.loggedText}>Logged</Text>
                </View>
              ) : (
                <Pressable
                  style={s.logBtn}
                  onPress={() => {
                    add({ slot: m.slot, name: m.name, kcal: m.kcal, p: m.p, c: m.c, f: m.f, source: 'guide' });
                    onLogged();
                  }}
                >
                  <PlusGoldXs width={14} height={14} />
                  <Text style={s.logBtnText}>Log this meal</Text>
                </Pressable>
              )}
            </View>
          </Card>
        );
      })}

      {!expanded ? (
        <Pressable style={s.more} onPress={() => setExpanded(true)}>
          <ChevronDownXs width={15} height={15} />
          <Text style={s.moreText}>Breakfast and lunch continue below</Text>
        </Pressable>
      ) : null}
    </>
  );
}

function Target({ value, label, color }: { value: string; label: string; color: string }) {
  const s = useStyles();
  return (
    <View style={{ flex: 1, alignItems: 'center' }}>
      <Text style={[s.targetValue, { color }]}>{value}</Text>
      <Text style={s.targetLabel}>{label}</Text>
    </View>
  );
}

function MealTile({ tint, image }: { tint: [string, string]; image?: string | null }) {
  const s = useStyles();
  return (
    <View style={s.tile}>
      <Svg style={StyleSheet.absoluteFill} viewBox="0 0 84 84">
        <Defs>
          <RadialGradient id="m" cx="25.2" cy="21" r="86" gradientUnits="userSpaceOnUse">
            <Stop offset="0" stopColor={tint[0]} />
            <Stop offset="0.7" stopColor={tint[1]} />
          </RadialGradient>
        </Defs>
        <Rect width="84" height="84" fill="url(#m)" />
      </Svg>
      <ForkWhite width={30} height={30} />
      {image ? <Image source={{ uri: image }} style={StyleSheet.absoluteFill} resizeMode="cover" accessibilityIgnoresInvertColors /> : null}
    </View>
  );
}

function TodayLog({ onAdd }: { onAdd: () => void }) {
  const { colors } = useTheme();
  const s = useStyles();
  const { log, totals, targets, remove } = useNutrition();
  const slots = SLOTS.filter((sl) => sl.id !== 'snack' || log.some((l) => l.slot === 'snack'));
  const visible = slots.filter((sl) => log.some((l) => l.slot === sl.id));
  const nextEmpty = slots.find((sl) => !log.some((l) => l.slot === sl.id));

  return (
    <>
      <GlowCard style={s.totals}>
        <View style={s.rowBetween}>
          <Text style={s.totalsTitle}>Calories</Text>
          <Text style={s.totalsValue}>
            {totals.kcal.toLocaleString('en-US')}
            <Text style={s.totalsOf}> / {targets.kcal.toLocaleString('en-US')} kcal</Text>
          </Text>
        </View>
        <View style={s.kcalTrack}>
          <LinearGradient {...goldHorizontal} style={{ height: 10, borderRadius: 5, width: `${Math.min(1, totals.kcal / targets.kcal) * 100}%` }} />
        </View>
        <View style={s.macroRow}>
          <MacroBar label="Protein" value={totals.p} target={targets.p} color={colors.gold} />
          <MacroBar label="Carbs" value={totals.c} target={targets.c} color={colors.info} />
          <MacroBar label="Fat" value={totals.f} target={targets.f} color={colors.warning} />
        </View>
      </GlowCard>

      {visible.map((sl) => {
        const items = log.filter((l) => l.slot === sl.id);
        const Icon = SLOT_ICON[sl.id] ?? ForkGold;
        return (
          <Card key={sl.id} style={s.slotCard}>
            <View style={s.rowBetween}>
              <View style={s.slotHead}>
                <Icon width={17} height={17} />
                <Text style={s.slotTitle}>{sl.label}</Text>
              </View>
              <Text style={s.slotKcal}>{items.reduce((n, i) => n + i.kcal, 0)} kcal</Text>
            </View>
            {items.map((i, idx) => (
              <View key={i.id} style={[s.item, idx > 0 && s.divided]}>
                <View style={{ flex: 1 }}>
                  <Text style={s.itemName}>{i.name}</Text>
                  <Text style={s.itemSub}>
                    {i.source === 'guide' ? 'From Meal Guide · ' : i.source === 'recipe' ? 'My recipe · ' : i.source === 'custom' ? 'Custom · ' : ''}
                    {macroLine(i)}
                  </Text>
                </View>
                <Text style={s.itemKcal}>{i.kcal}</Text>
                <Pressable onPress={() => remove(i.id)} hitSlop={10} accessibilityLabel={`Remove ${i.name}`} style={s.removeBtn}>
                  <CloseSm width={14} height={14} />
                </Pressable>
              </View>
            ))}
          </Card>
        );
      })}

      {nextEmpty ? (
        <View style={s.emptySlot}>
          <View style={s.rowBetween}>
            <View style={s.slotHead}>
              {(() => {
                const Icon = SLOT_ICON[nextEmpty.id] ?? ForkGold;
                return <Icon width={17} height={17} />;
              })()}
              <Text style={s.slotTitle}>{nextEmpty.label}</Text>
            </View>
            <Text style={[s.slotKcal, { color: colors.textFaint }]}>—</Text>
          </View>
          <Text style={s.emptyText}>Nothing logged yet</Text>
        </View>
      ) : null}

      <PrimaryButton label="Add food" leadingIcon={PlusDark} onPress={onAdd} />
    </>
  );
}

function MacroBar({ label, value, target, color }: { label: string; value: number; target: number; color: string }) {
  const { colors } = useTheme();
  const s = useStyles();
  return (
    <View style={{ flex: 1 }}>
      <Text style={s.macroLabel}>
        {label} <Text style={{ fontFamily: fonts.bold, color: colors.text }}>{value}</Text>/{target}g
      </Text>
      <View style={s.macroTrack}>
        <View style={{ height: 6, borderRadius: 3, backgroundColor: color, width: `${Math.min(1, value / target) * 100}%` }} />
      </View>
    </View>
  );
}

type Window = { title: string; color: keyof Palette; line: string; note?: string };
const GAME_WINDOWS: Window[] = [
  { title: 'Pre-game', color: 'danger', line: 'Full balanced meal 3–4 hours before — lean protein, rice or pasta, vegetables.' },
  { title: 'During', color: 'practice', line: 'Hydration and quick carbs — water, sports drink, fruit chews.' },
  { title: 'Post-game', color: 'skill', line: 'Protein + carbs within an hour: chicken rice bowl, chocolate milk.' },
];
const WORKOUT_WINDOWS: Window[] = [
  { title: 'Pre-workout', color: 'gold', line: 'Light carbs + some protein 1–2 hours before: banana oat bowl, toast & honey.' },
  { title: 'During', color: 'practice', line: 'Hydration and quick carbs — water, sports drink, fruit chews.' },
  { title: 'Post-workout', color: 'skill', line: 'Protein + carbs for recovery: chicken rice bowl, chocolate milk.' },
];

const toMinutes = (t: string) => {
  const m = t.match(/(\d+):(\d+)\s*(AM|PM)/i);
  return m ? ((Number(m[1]) % 12) + (m[3].toUpperCase() === 'PM' ? 12 : 0)) * 60 + Number(m[2]) : 0;
};

/** Windows around today's game, or else today's first practice / skill session, from the athlete's calendar. */
function Timing() {
  const { colors } = useTheme();
  const s = useStyles();
  const { events } = useCalendar();
  const { today } = useTraining();
  const { dayType } = useNutrition();
  const todays = events.filter((e) => e.date === today).sort(sortByStart);
  const anchor = todays.find((e) => e.type === 'game' || e.type === 'tournament') ?? todays[0];
  const isGame = anchor?.type === 'game' || anchor?.type === 'tournament';
  const windows = isGame ? GAME_WINDOWS : WORKOUT_WINDOWS;
  const now = new Date();
  const minutesNow = now.getHours() * 60 + now.getMinutes();
  const active = anchor ? (minutesNow < toMinutes(anchor.start) ? 0 : minutesNow <= toMinutes(anchor.end) ? 1 : 2) : dayType === 'rest' ? -1 : 0;

  return (
    <>
      <View style={s.notice}>
        <ClockGold width={18} height={18} />
        <Text style={s.noticeText}>
          {anchor ? (
            <>
              Today: {EVENT_TYPES[anchor.type].label} at <Text style={{ fontFamily: fonts.extrabold, color: colors.gold }}>{anchor.start}</Text>
              {anchor.title ? ` · ${anchor.title}` : ''}
            </>
          ) : dayType === 'rest' ? (
            'Rest day: nothing on your calendar. Eat balanced meals and keep hydrated.'
          ) : (
            'No calendar event today — timing shown around your workout.'
          )}
        </Text>
      </View>
      {windows.map((w, i) => {
        const on = i === active;
        const next = windows[i + 1]?.color;
        const card = (
          <>
            <Text style={s.windowTitle}>{w.title}</Text>
            <Text style={s.windowLine}>{w.line}</Text>
            {w.note ? <Text style={s.windowNote}>{w.note}</Text> : null}
          </>
        );
        return (
          <View key={w.title} style={s.windowRow}>
            {next ? <LinearGradient colors={[colors[w.color], colors[next]]} style={s.rail} /> : null}
            <View
              style={[
                s.node,
                { borderColor: colors[w.color] },
                on && { backgroundColor: colors.goldFill, shadowColor: colors.goldFill, shadowOpacity: 0.5, shadowRadius: 5, shadowOffset: { width: 0, height: 0 } },
              ]}
            />
            {on ? (
              <LinearGradient colors={[colors.glowStart, colors.surface]} start={{ x: 0.3, y: 0 }} end={{ x: 0.7, y: 1 }} style={[s.window, { borderColor: colors.gold }]}>
                {card}
              </LinearGradient>
            ) : (
              <View style={s.window}>{card}</View>
            )}
          </View>
        );
      })}
    </>
  );
}


const useStyles = makeStyles((colors) => ({
  screen: { flex: 1, backgroundColor: colors.bg },
  header: { height: 60, alignItems: 'center', justifyContent: 'center', borderBottomWidth: 1, borderBottomColor: colors.divider },
  headerTitle: { fontFamily: fonts.bold, fontSize: 17, color: colors.text },
  tabs: { flexDirection: 'row' },
  tab: { flex: 1, alignItems: 'center', paddingTop: 12, paddingBottom: 11, borderBottomWidth: 1, borderBottomColor: colors.divider },
  tabOn: { borderBottomWidth: 3, borderBottomColor: colors.gold },
  tabText: { fontFamily: fonts.semibold, fontSize: 15, color: colors.textCaption },
  tabTextOn: { fontFamily: fonts.extrabold, color: colors.gold },
  body: { paddingTop: 14, paddingHorizontal: 20, paddingBottom: 24 },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  divided: { borderTopWidth: 1, borderTopColor: colors.divider },

  guideHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingBottom: 12 },
  guideTitle: { fontFamily: fonts.extrabold, fontSize: 18, color: colors.text },
  goalBadge: { height: 24, flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 10, borderRadius: 12, backgroundColor: colors.chip },
  goalBadgeText: { fontFamily: fonts.bold, fontSize: 11, letterSpacing: 0.3, color: colors.textMuted },
  targets: { flexDirection: 'row', paddingHorizontal: 8, paddingVertical: 14, marginBottom: 12 },
  targetValue: { fontFamily: fonts.black, fontSize: 20 },
  targetLabel: { fontFamily: fonts.regular, fontSize: 12, color: colors.textCaption, paddingTop: 2 },
  meal: { flexDirection: 'row', gap: 14, padding: 12, marginBottom: 10 },
  tile: { width: 84, height: 84, borderRadius: 16, overflow: 'hidden', borderWidth: 1, borderColor: colors.hairline, alignItems: 'center', justifyContent: 'center' },
  recipeLink: { fontFamily: fonts.bold, fontSize: 12, color: colors.gold, paddingTop: 6 },
  credit: { fontFamily: fonts.regular, fontSize: 11, color: colors.textFaint, paddingTop: 2 },
  mealSlot: { fontFamily: fonts.extrabold, fontSize: 10, letterSpacing: 1.8, textTransform: 'uppercase', color: colors.gold },
  mealName: { fontFamily: fonts.extrabold, fontSize: 16, color: colors.text, paddingTop: 4 },
  mealMacros: { fontFamily: fonts.regular, fontSize: 12, color: colors.textCaption, paddingTop: 3 },
  logBtn: {
    marginTop: 10,
    alignSelf: 'flex-start',
    height: 36,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.gold,
  },
  logBtnText: { fontFamily: fonts.extrabold, fontSize: 13, letterSpacing: 0.2, color: colors.gold },
  logged: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingTop: 10 },
  loggedText: { fontFamily: fonts.extrabold, fontSize: 14, color: colors.success },
  more: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingTop: 2 },
  moreText: { fontFamily: fonts.regular, fontSize: 13, color: colors.textCaption },

  totals: { paddingHorizontal: 16, paddingVertical: 14, marginBottom: 12 },
  totalsTitle: { fontFamily: fonts.extrabold, fontSize: 16, color: colors.gold },
  totalsValue: { fontFamily: fonts.black, fontSize: 18, color: colors.gold },
  totalsOf: { fontFamily: fonts.regular, fontSize: 14, color: colors.textMuted },
  kcalTrack: { marginTop: 10, height: 10, borderRadius: 5, backgroundColor: colors.track, overflow: 'hidden' },
  macroRow: { flexDirection: 'row', gap: 12, paddingTop: 14 },
  macroLabel: { fontFamily: fonts.regular, fontSize: 12, color: colors.textCaption },
  macroTrack: { marginTop: 6, height: 6, borderRadius: 3, backgroundColor: colors.trackSolid, overflow: 'hidden' },
  slotCard: { paddingHorizontal: 16, paddingTop: 12, paddingBottom: 4, marginBottom: 10 },
  slotHead: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  slotTitle: { fontFamily: fonts.extrabold, fontSize: 16, color: colors.text },
  slotKcal: { fontFamily: fonts.regular, fontSize: 13, color: colors.textCaption },
  item: { minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: 12 },
  itemName: { fontFamily: fonts.semibold, fontSize: 15, color: colors.text },
  itemSub: { fontFamily: fonts.regular, fontSize: 12, color: colors.textCaption, paddingTop: 2 },
  itemKcal: { fontFamily: fonts.bold, fontSize: 15, color: colors.text },
  removeBtn: { width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.chip },
  emptySlot: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    marginBottom: 12,
    borderRadius: radii.card,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: colors.divider,
    backgroundColor: colors.surface,
  },
  emptyText: { fontFamily: fonts.regular, fontSize: 13, color: colors.textFaint, paddingTop: 6 },

  notice: {
    flexDirection: 'row',
    gap: 12,
    padding: 14,
    marginBottom: 16,
    borderRadius: 14,
    backgroundColor: colors.goldTint,
    borderWidth: 1,
    borderColor: 'rgba(212,160,23,0.3)',
  },
  noticeText: { flex: 1, fontFamily: fonts.regular, fontSize: 14, lineHeight: 20, color: colors.text },
  windowRow: { paddingLeft: 34, paddingBottom: 14 },
  rail: { position: 'absolute', left: 11, top: 26, bottom: 0, width: 2 },
  node: { position: 'absolute', left: 3, top: 18, width: 18, height: 18, borderRadius: 9, borderWidth: 3, backgroundColor: colors.bg },
  window: { paddingHorizontal: 16, paddingVertical: 14, borderRadius: radii.card, borderWidth: 1, borderColor: colors.divider, backgroundColor: colors.surface },
  windowTitle: { fontFamily: fonts.extrabold, fontSize: 17, color: colors.text },
  windowLine: { fontFamily: fonts.regular, fontSize: 13, color: colors.textWarm, paddingTop: 6 },
  windowNote: { fontFamily: fonts.regular, fontSize: 12, color: colors.textHint, paddingTop: 4 },
}));
