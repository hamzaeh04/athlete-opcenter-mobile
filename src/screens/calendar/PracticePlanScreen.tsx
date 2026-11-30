import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';

import type { RootStackParamList } from '../../navigation/types';
import { colors, fonts, goldDiagonal, radii } from '../../theme';
import { PrimaryButton } from '../../components/ui';
import { AppScreen, Card } from '../../components/app';
import { PickerField } from '../../components/fields';
import { Badge } from '../../components/onboarding';
import { CalendarEvent, dateKey, formatTime, useCalendar } from '../../state/calendar';
import { Drill, TEMPLATES, useSkills } from '../../state/skills';
import { ArmCareTint, Calendar, CalendarDark, ClockMd, Drag, PencilGold, PlusWhite } from '../../assets/icons';

type Props = NativeStackScreenProps<RootStackParamList, 'PracticePlan'>;

const DAYS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

export default function PracticePlanScreen({ navigation, route }: Props) {
  const { draft, activate } = useSkills();
  const { addMany } = useCalendar();
  const template = TEMPLATES.find((t) => t.id === route.params.templateId) ?? TEMPLATES[0];
  const [plan, setPlan] = useState(() => draft(template.id));
  const [editing, setEditing] = useState<string | null>(null);

  const setDrill = (id: string, patch: Partial<Drill>) =>
    setPlan((p) => ({ ...p, drills: p.drills.map((d) => (d.id === id ? { ...d, ...patch } : d)) }));

  const addDrill = () => {
    const id = `new-${Date.now()}`;
    setPlan((p) => ({ ...p, drills: [...p.drills, { id, name: 'New drill', dose: '3 × 10' }] }));
    setEditing(id);
  };

  const save = () => {
    activate(plan);
    const sessions: CalendarEvent[] = [];
    let n = 0;
    for (let i = 0; i < template.weeks * 7; i++) {
      const d = new Date(plan.start);
      d.setDate(d.getDate() + i);
      if (!plan.days[d.getDay()]) continue;
      n++;
      const end = new Date(plan.time);
      end.setMinutes(end.getMinutes() + 45);
      sessions.push({
        id: `${template.id}-${dateKey(d)}`,
        type: 'skill',
        title: `${template.name} · Day ${n}`,
        sport: template.for.startsWith('soccer') ? 'soccer' : 'baseball',
        date: dateKey(d),
        start: formatTime(plan.time),
        end: formatTime(end),
        reminder: '1 hour before',
        planId: template.id,
      });
    }
    addMany(sessions);
    navigation.navigate('Main', { screen: 'CalendarTab' });
  };

  return (
    <AppScreen
      title={template.name}
      onBack={navigation.goBack}
      bodyStyle={{ paddingHorizontal: 24, paddingTop: 18 }}
      footer={<PrimaryButton label="Add to calendar" leadingIcon={CalendarDark} onPress={save} />}
    >
      <Text style={s.label}>Practice days</Text>
      <View style={s.days}>
        {DAYS.map((d, i) => {
          const on = plan.days[i];
          const toggle = () => setPlan((p) => ({ ...p, days: p.days.map((v, j) => (j === i ? !v : v)) }));
          return on ? (
            <Pressable key={i} onPress={toggle}>
              <LinearGradient {...goldDiagonal} style={s.day}>
                <Text style={[s.dayText, { fontFamily: fonts.extrabold, color: colors.bg }]}>{d}</Text>
              </LinearGradient>
            </Pressable>
          ) : (
            <Pressable key={i} onPress={toggle} style={[s.day, s.dayOff]}>
              <Text style={s.dayText}>{d}</Text>
            </Pressable>
          );
        })}
      </View>

      <View style={{ flexDirection: 'row', gap: 12 }}>
        <PickerField
          label="Start date"
          icon={Calendar}
          mode="date"
          height={52}
          value={plan.start}
          onChange={(start) => setPlan((p) => ({ ...p, start }))}
          format={(d) => d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
          style={{ flex: 1, paddingTop: 0 }}
        />
        <PickerField
          label="Time"
          icon={ClockMd}
          mode="time"
          height={52}
          value={plan.time}
          onChange={(time) => setPlan((p) => ({ ...p, time }))}
          format={formatTime}
          style={{ flex: 1, paddingTop: 0 }}
        />
      </View>

      <View style={s.drillsHead}>
        <Text style={s.drillsTitle}>
          Drills <Text style={s.editable}>(editable)</Text>
        </Text>
        <Badge label={String(plan.drills.length)} />
      </View>

      <Card style={{ paddingHorizontal: 14 }}>
        {plan.drills.map((d, i) => (
          <View key={d.id} style={[s.drill, i > 0 && s.divided]}>
            <Drag width={18} height={18} />
            {editing === d.id ? (
              <View style={{ flex: 1, gap: 4 }}>
                <TextInput value={d.name} onChangeText={(name) => setDrill(d.id, { name })} style={s.editName} selectionColor={colors.gold} autoFocus />
                <TextInput value={d.dose} onChangeText={(dose) => setDrill(d.id, { dose })} style={s.editDose} selectionColor={colors.gold} />
              </View>
            ) : (
              <View style={{ flex: 1 }}>
                <Text style={s.drillName}>{d.name}</Text>
                <Text style={s.drillDose}>{d.dose}</Text>
              </View>
            )}
            <Pressable style={s.edit} onPress={() => setEditing(editing === d.id ? null : d.id)} hitSlop={8}>
              <PencilGold width={14} height={14} />
              <Text style={s.editText}>{editing === d.id ? 'Done' : 'Edit'}</Text>
            </Pressable>
          </View>
        ))}
      </Card>

      <Pressable style={s.add} onPress={addDrill}>
        <PlusWhite width={17} height={17} />
        <Text style={s.addText}>Add drill</Text>
      </Pressable>

      {template.armCare ? (
        <Pressable style={s.arm} onPress={() => navigation.navigate('ArmCare')}>
          <ArmCareTint width={18} height={18} />
          <Text style={s.armText}>Arm care added on throwing days</Text>
          <Text style={s.armView}>View</Text>
        </Pressable>
      ) : null}
    </AppScreen>
  );
}

const s = StyleSheet.create({
  label: { fontFamily: fonts.semibold, fontSize: 12, letterSpacing: 0.8, textTransform: 'uppercase', color: colors.textMuted, paddingBottom: 8 },
  days: { flexDirection: 'row', justifyContent: 'space-between', paddingBottom: 16 },
  day: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center' },
  dayOff: { borderWidth: 1, borderColor: colors.border },
  dayText: { fontFamily: fonts.semibold, fontSize: 15, color: colors.textMuted },
  drillsHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: 14, paddingBottom: 10 },
  drillsTitle: { fontFamily: fonts.extrabold, fontSize: 17, color: colors.text },
  editable: { fontFamily: fonts.semibold, fontSize: 14, color: colors.textDim },
  drill: { minHeight: 60, flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10 },
  divided: { borderTopWidth: 1, borderTopColor: colors.divider },
  drillName: { fontFamily: fonts.bold, fontSize: 16, color: colors.text },
  drillDose: { fontFamily: fonts.regular, fontSize: 13, color: colors.textCaption, paddingTop: 2 },
  editName: { fontFamily: fonts.bold, fontSize: 16, color: colors.text, padding: 0, borderBottomWidth: 1, borderBottomColor: colors.gold },
  editDose: { fontFamily: fonts.regular, fontSize: 13, color: colors.textCaption, padding: 0 },
  edit: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  editText: { fontFamily: fonts.bold, fontSize: 14, color: colors.gold },
  add: {
    marginTop: 12,
    height: 44,
    borderRadius: radii.md,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: colors.border,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  addText: { fontFamily: fonts.extrabold, fontSize: 14, letterSpacing: 0.2, color: colors.text },
  arm: {
    marginTop: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 14,
    backgroundColor: colors.goldTint,
    borderWidth: 1,
    borderColor: 'rgba(212,160,23,0.3)',
  },
  armText: { flex: 1, fontFamily: fonts.regular, fontSize: 14, color: colors.text },
  armView: { fontFamily: fonts.bold, fontSize: 14, color: colors.gold },
});
