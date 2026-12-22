import { useMemo, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { CompositeScreenProps } from '@react-navigation/native';
import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';

import type { MainTabParamList, RootStackParamList } from '../../navigation/types';
import { fonts, goldDiagonal, radii, makeStyles, useTheme } from '../../theme';
import { OutlineButton } from '../../components/ui';
import { CalendarEvent, dateKey, EVENT_TYPES, sortByStart, useCalendar } from '../../state/calendar';
import { ChevronLeft, ChevronRightMd, MonthNext, PlusGold, TargetGold } from '../../assets/icons';

type Props = CompositeScreenProps<BottomTabScreenProps<MainTabParamList, 'CalendarTab'>, NativeStackScreenProps<RootStackParamList>>;

const WEEKDAYS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

export default function CalendarScreen({ navigation }: Props) {
  const { colors } = useTheme();
  const s = useStyles();
  const { events, loading, pending, rejected, clearRejected, refresh } = useCalendar();
  const today = new Date();
  const [month, setMonth] = useState(() => new Date(today.getFullYear(), today.getMonth(), 1));
  const [selected, setSelected] = useState(dateKey(today));

  const byDay = useMemo(() => {
    const map: Record<string, CalendarEvent[]> = {};
    for (const e of events) (map[e.date] ??= []).push(e);
    return map;
  }, [events]);

  const weeks = useMemo(() => {
    const first = month.getDay();
    const days = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
    const cells: (number | null)[] = [...Array(first).fill(null), ...Array.from({ length: days }, (_, i) => i + 1)];
    while (cells.length % 7) cells.push(null);
    return Array.from({ length: cells.length / 7 }, (_, w) => cells.slice(w * 7, w * 7 + 7));
  }, [month]);

  // Pull down: send what's queued and pick up changes from other devices.
  const [refreshing, setRefreshing] = useState(false);
  const pull = () => {
    setRefreshing(true);
    refresh().finally(() => setRefreshing(false));
  };

  const shift = (n: number) => setMonth((m) => new Date(m.getFullYear(), m.getMonth() + n, 1));
  const dayEvents = (byDay[selected] ?? []).slice().sort(sortByStart);
  const selectedDate = new Date(`${selected}T00:00:00`);

  return (
    <SafeAreaView style={s.screen} edges={['top', 'left', 'right']}>
      <View style={s.header}>
        <View style={{ width: 40 }} />
        <Text style={s.headerTitle}>Calendar</Text>
        <Pressable style={s.add} onPress={() => navigation.navigate('EventSheet', { date: selected })} accessibilityLabel="Add event">
          <PlusGold width={20} height={20} />
        </Pressable>
      </View>

      <ScrollView
        contentContainerStyle={s.body}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={pull} tintColor={colors.gold} />}
      >
        <View style={s.monthRow}>
          <Pressable style={s.navBtn} onPress={() => shift(-1)} accessibilityLabel="Previous month">
            <ChevronLeft width={20} height={20} />
          </Pressable>
          <Text style={s.month}>{month.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}</Text>
          <Pressable style={s.navBtn} onPress={() => shift(1)} accessibilityLabel="Next month">
            <MonthNext width={20} height={20} />
          </Pressable>
        </View>

        <View style={s.weekRow}>
          {WEEKDAYS.map((d, i) => (
            <Text key={i} style={s.weekday}>
              {d}
            </Text>
          ))}
        </View>

        <View style={{ gap: 4 }}>
          {weeks.map((week, wi) => (
            <View key={wi} style={s.weekRow}>
              {week.map((day, di) => {
                if (!day) return <View key={di} style={s.cellEmpty} />;
                const key = dateKey(new Date(month.getFullYear(), month.getMonth(), day));
                const list = byDay[key] ?? [];
                const isSel = key === selected;
                const dots = list.slice(0, 3).map((e, i) => (
                  <View key={i} style={[s.dot, { backgroundColor: colors[EVENT_TYPES[e.type].color] }, isSel && s.dotOnGold]} />
                ));
                return isSel ? (
                  <LinearGradient key={di} {...goldDiagonal} style={[s.cell, s.cellSel]}>
                    <Text style={[s.cellNum, s.cellNumSel]}>{day}</Text>
                    <View style={s.dots}>{dots}</View>
                  </LinearGradient>
                ) : (
                  <Pressable key={di} style={[s.cell, s.cellIdle]} onPress={() => setSelected(key)}>
                    <Text style={s.cellNum}>{day}</Text>
                    <View style={s.dots}>{dots}</View>
                  </Pressable>
                );
              })}
            </View>
          ))}
        </View>

        <View style={s.legend}>
          {Object.values(EVENT_TYPES).map((t) => (
            <View key={t.label} style={s.legendItem}>
              <View style={[s.legendDot, { backgroundColor: colors[t.color] }]} />
              <Text style={s.legendText}>{t.label}</Text>
            </View>
          ))}
        </View>

        <Text style={s.dayTitle}>{selectedDate.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}</Text>
        {rejected ? (
          <Pressable onPress={clearRejected}>
            <Text style={[s.empty, { color: colors.dangerText }]}>{`A change wasn’t saved: ${rejected}. Tap to dismiss.`}</Text>
          </Pressable>
        ) : null}
        {pending ? <Text style={s.empty}>{`${pending} change${pending === 1 ? '' : 's'} waiting for a connection — saved on this phone.`}</Text> : null}
        {dayEvents.length === 0 ? <Text style={s.empty}>{loading ? 'Loading your calendar…' : 'Nothing scheduled. Tap + to add a game, practice or tournament.'}</Text> : null}
        {dayEvents.map((e) => (
          <Pressable
            key={e.id}
            style={[s.event, { borderColor: colors[EVENT_TYPES[e.type].color] }]}
            // Every event is the athlete's to change, Skills sessions too.
            onPress={() => navigation.navigate('EventSheet', { id: e.id })}
          >
            <View style={{ flex: 1 }}>
              <Text style={s.eventTitle} numberOfLines={1}>
                {e.title}
              </Text>
              <Text style={s.eventSub}>
                {`${e.start} – ${e.end}${e.planId ? ' · Skills plan' : ''}${e.reminder !== 'None' ? ` · reminder ${e.reminder.replace(' before', '').replace('hour', 'hr')}` : ''}`}
              </Text>
            </View>
            <ChevronRightMd width={18} height={18} />
          </Pressable>
        ))}

        <View style={{ paddingTop: 4 }}>
          <OutlineButton label="Skills practice plans" icon={TargetGold} iconSize={17} height={44} onPress={() => navigation.navigate('Skills')} />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const useStyles = makeStyles((colors) => ({
  screen: { flex: 1, backgroundColor: colors.bg },
  header: {
    height: 60,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.divider,
  },
  headerTitle: { fontFamily: fonts.bold, fontSize: 17, color: colors.text },
  add: {
    width: 40,
    height: 40,
    borderRadius: radii.md,
    backgroundColor: colors.goldTint,
    borderWidth: 1,
    borderColor: 'rgba(212,160,23,0.4)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: { paddingTop: 14, paddingHorizontal: 20, paddingBottom: 20 },
  monthRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingBottom: 12 },
  navBtn: { width: 40, height: 40, borderRadius: radii.md, alignItems: 'center', justifyContent: 'center' },
  month: { fontFamily: fonts.extrabold, fontSize: 18, color: colors.text },
  weekRow: { flexDirection: 'row', gap: 3 },
  weekday: { flex: 1, textAlign: 'center', fontFamily: fonts.bold, fontSize: 11, color: colors.textDim, paddingBottom: 8 },
  cellEmpty: { flex: 1, height: 50 },
  cell: { flex: 1, height: 50, borderRadius: radii.md, alignItems: 'center', justifyContent: 'center', gap: 5 },
  cellIdle: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.chip },
  // drop-shadow(0 6px 9px rgba(212,160,23,0.3))
  cellSel: { shadowColor: colors.goldFill, shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.3, shadowRadius: 9, elevation: 6 },
  cellNum: { fontFamily: fonts.regular, fontSize: 15, color: colors.textBright },
  cellNumSel: { fontFamily: fonts.black, color: colors.onGold },
  dots: { flexDirection: 'row', gap: 3, height: 6 },
  dot: { width: 6, height: 6, borderRadius: 3 },
  dotOnGold: { borderWidth: 1, borderColor: colors.bg },
  legend: { flexDirection: 'row', flexWrap: 'wrap', gap: 14, paddingTop: 14, paddingBottom: 18 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  legendDot: { width: 8, height: 8, borderRadius: 4 },
  legendText: { fontFamily: fonts.regular, fontSize: 12, color: colors.textWarm },
  dayTitle: { fontFamily: fonts.extrabold, fontSize: 17, color: colors.text, paddingBottom: 10 },
  empty: { fontFamily: fonts.regular, fontSize: 14, color: colors.textCaption, paddingBottom: 12 },
  event: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    marginBottom: 8,
    borderRadius: radii.card,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderLeftWidth: 3,
  },
  eventTitle: { fontFamily: fonts.extrabold, fontSize: 16, color: colors.text },
  eventSub: { fontFamily: fonts.regular, fontSize: 13, color: colors.textCaption, paddingTop: 2 },
}));
