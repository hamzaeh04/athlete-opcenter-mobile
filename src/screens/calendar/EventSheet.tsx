import { useState } from 'react';
import { Alert, KeyboardAvoidingView, Pressable, ScrollView, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';

import type { RootStackParamList } from '../../navigation/types';
import { fonts, goldDiagonal, makeStyles, useTheme } from '../../theme';
import { SlideUp } from '../../components/SlideUp';
import { FormError, PrimaryButton } from '../../components/ui';
import { IconSquare } from '../../components/app';
import { FieldLabel, InputField, PickerField, SelectField } from '../../components/fields';
import { SPORTS, SportId, useOnboarding } from '../../state/onboarding';
import { CalendarEvent, dateKey, EVENT_TYPES, EventType, formatTime, parseKey, REMINDERS, to24, useCalendar } from '../../state/calendar';
import { newItemId } from '../../sync/syncedList';
import { Bell, Calendar, ChipBaseballActive, ChipSoccer, ClockMd, CloseSm, Note, Pencil, SportSoftballSm, TrashRed } from '../../assets/icons';
import type { IconComponent } from '../../assets/icons';

type Props = NativeStackScreenProps<RootStackParamList, 'EventSheet'>;

const SPORT_ICON: Record<SportId, IconComponent> = { baseball: ChipBaseballActive, softball: SportSoftballSm, soccer: ChipSoccer };

function timeOn(base: Date, label: string) {
  const m = label.match(/(\d+):(\d+)\s*(AM|PM)/i);
  const d = new Date(base);
  if (m) d.setHours((Number(m[1]) % 12) + (m[3].toUpperCase() === 'PM' ? 12 : 0), Number(m[2]), 0, 0);
  return d;
}

export default function EventSheet({ navigation, route }: Props) {
  const { colors } = useTheme();
  const s = useStyles();
  const insets = useSafeAreaInsets();
  const { events, upsert, remove } = useCalendar();
  const { state: profile } = useOnboarding();
  const sports: SportId[] = profile.sports.length ? profile.sports : ['baseball', 'soccer'];
  const existing = route.params?.id ? events.find((e) => e.id === route.params?.id) : undefined;

  const baseDate = existing ? parseKey(existing.date) : route.params?.date ? parseKey(route.params.date) : new Date();
  const [type, setType] = useState<EventType>(existing?.type ?? 'game');
  const [title, setTitle] = useState(existing?.title ?? '');
  const [sport, setSport] = useState<SportId>(existing?.sport ?? sports[0]);
  const [date, setDate] = useState(baseDate);
  const [start, setStart] = useState(timeOn(baseDate, existing?.start ?? '6:00 PM'));
  const [end, setEnd] = useState(timeOn(baseDate, existing?.end ?? '8:30 PM'));
  const [reminder, setReminder] = useState<CalendarEvent['reminder']>(existing?.reminder ?? '1 hour before');
  const [notes, setNotes] = useState(existing?.notes ?? '');
  const [error, setError] = useState<string | null>(null);

  const save = () => {
    if (to24(formatTime(end)) <= to24(formatTime(start))) {
      setError('The end time must be after the start time.');
      return;
    }
    upsert({
      id: existing?.id ?? newItemId('evt'),
      type,
      title: title.trim() || EVENT_TYPES[type].label,
      sport,
      date: dateKey(date),
      start: formatTime(start),
      end: formatTime(end),
      reminder,
      notes: notes.trim() || undefined,
      planId: existing?.planId,
    });
    navigation.goBack();
  };

  const confirmDelete = () => {
    if (!existing) return;
    Alert.alert('Delete this event?', `“${existing.title}” will be removed from your calendar.`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => {
          remove(existing.id);
          navigation.goBack();
        },
      },
    ]);
  };

  return (
    <KeyboardAvoidingView behavior="padding" style={s.root}>
      <Pressable style={s.backdrop} onPress={navigation.goBack} accessibilityLabel="Dismiss" />
      <SlideUp onDismiss={navigation.goBack} style={[s.sheet, { marginTop: insets.top + 8 }]}>
        <View style={s.grabber} />
        <ScrollView contentContainerStyle={{ paddingBottom: Math.max(insets.bottom, 20) }} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          <View style={s.head}>
            <Text style={s.title}>{existing ? 'Edit event' : 'New event'}</Text>
            <IconSquare icon={CloseSm} tone="surface" size={40} onPress={navigation.goBack} label="Close" />
          </View>

          <View style={{ paddingTop: 10 }}>
            <FieldLabel>Event type</FieldLabel>
          </View>
          <View style={s.wrap}>
            {(Object.keys(EVENT_TYPES) as EventType[]).map((t) => {
              const on = t === type;
              const { label } = EVENT_TYPES[t];
              const color = colors[EVENT_TYPES[t].color];
              return (
                <Pressable
                  key={t}
                  onPress={() => setType(t)}
                  style={[s.chip, on && { backgroundColor: `${color}29`, borderColor: color }]}
                >
                  <View style={[s.typeDot, { backgroundColor: color }]} />
                  <Text style={[s.chipText, on && { fontFamily: fonts.extrabold, color: t === 'game' ? colors.dangerChip : colors.text }]}>{label}</Text>
                </Pressable>
              );
            })}
          </View>

          <InputField label="Title" icon={Pencil} value={title} onChangeText={setTitle} placeholder="e.g. Game vs Eagles" />

          <View style={{ paddingTop: 12 }}>
            <FieldLabel>Sport</FieldLabel>
          </View>
          <View style={[s.wrap, { paddingTop: 0 }]}>
            {sports.map((id) => {
              const on = id === sport;
              const Icon = SPORT_ICON[id];
              const inner = (
                <>
                  <Icon width={16} height={16} tintColor={on ? colors.onGold : colors.textSoft} />
                  <Text style={[s.chipText, on && { fontFamily: fonts.extrabold, color: colors.onGold }]}>{SPORTS[id].name}</Text>
                </>
              );
              return on ? (
                <LinearGradient key={id} {...goldDiagonal} style={[s.chip, { borderColor: colors.goldFill }]}>
                  {inner}
                </LinearGradient>
              ) : (
                <Pressable key={id} style={s.chip} onPress={() => setSport(id)}>
                  {inner}
                </Pressable>
              );
            })}
          </View>

          <PickerField
            label="Date"
            icon={Calendar}
            mode="date"
            value={date}
            onChange={setDate}
            format={(d) => d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })}
          />
          <View style={{ flexDirection: 'row', gap: 12 }}>
            <PickerField label="Start" icon={ClockMd} mode="time" value={start} onChange={setStart} format={formatTime} style={{ flex: 1 }} />
            <PickerField label="End" icon={ClockMd} mode="time" value={end} onChange={setEnd} format={formatTime} style={{ flex: 1 }} />
          </View>
          <SelectField label="Reminder" icon={Bell} value={reminder} options={REMINDERS} onChange={setReminder} />
          <InputField label="Notes (optional)" icon={Note} value={notes} onChangeText={setNotes} placeholder="Add a note" multiline maxLength={500} />

          {existing?.planId ? (
            <Pressable style={s.planLink} onPress={() => navigation.navigate('PracticePlan', { templateId: existing.planId! })}>
              <Text style={s.planLinkText}>From your Skills plan · view plan</Text>
            </Pressable>
          ) : null}
          <FormError message={error} style={{ paddingTop: 10 }} />
          <View style={{ paddingTop: 14 }}>
            <PrimaryButton label="Save event" onPress={save} />
          </View>
          {existing ? (
            <Pressable style={s.delete} onPress={confirmDelete}>
              <TrashRed width={15} height={15} />
              <Text style={s.deleteText}>Delete event</Text>
            </Pressable>
          ) : null}
        </ScrollView>
      </SlideUp>
    </KeyboardAvoidingView>
  );
}

const useStyles = makeStyles((colors) => ({
  root: { flex: 1, justifyContent: 'flex-end' },
  backdrop: { position: 'absolute', inset: 0, backgroundColor: 'rgba(0,0,0,0.62)' },
  sheet: {
    flexShrink: 1,
    backgroundColor: colors.sheet,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingTop: 10,
    paddingHorizontal: 24,
  },
  grabber: { alignSelf: 'center', width: 40, height: 5, borderRadius: 3, backgroundColor: colors.borderStrong },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: 16 },
  title: { fontFamily: fonts.extrabold, fontSize: 26, color: colors.text },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingTop: 0 },
  chip: {
    height: 38,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 16,
    borderRadius: 19,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  typeDot: { width: 8, height: 8, borderRadius: 4 },
  chipText: { fontFamily: fonts.semibold, fontSize: 14, color: colors.textSoft },
  planLink: { paddingTop: 12 },
  planLinkText: { fontFamily: fonts.bold, fontSize: 14, color: colors.gold },
  delete: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingTop: 12 },
  deleteText: { fontFamily: fonts.bold, fontSize: 14, color: colors.dangerText },
}));
