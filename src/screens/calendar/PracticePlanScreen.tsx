import { useRef, useState, type ComponentRef } from 'react';
import { ActivityIndicator, Alert, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';

import type { RootStackParamList } from '../../navigation/types';
import { colors, fonts, goldDiagonal, radii } from '../../theme';
import { FormError, PrimaryButton } from '../../components/ui';
import { AppScreen, Card } from '../../components/app';
import { PickerField } from '../../components/fields';
import { Badge } from '../../components/onboarding';
import { dateKey, formatTime, parseKey, to24 } from '../../state/calendar';
import { useSkills, type SkillTemplate } from '../../state/skills';
import type { ActiveSkillPlan } from '../../api/m3Types';
import { ArmCareTint, Calendar, CalendarDark, ClockMd, Drag, PencilGold, PlusWhite, TrashRed } from '../../assets/icons';

type Props = NativeStackScreenProps<RootStackParamList, 'PracticePlan'>;

const DAYS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

type Drill = { id: string; name: string; dose: string };
type Draft = { days: boolean[]; start: Date; time: Date; drills: Drill[] };

/** The form: the active plan's choices when it's this plan, else the template's suggestion. */
function draftFor(template: SkillTemplate, active: ActiveSkillPlan | null): Draft {
  const mine = active?.templateId === template.id ? active : null;
  const time = new Date();
  const [h, m] = (mine?.time ?? '16:00').split(':').map(Number);
  time.setHours(h, m, 0, 0);
  const days = (mine?.days ?? template.defaultDays).reduce((list, d) => ((list[d] = true), list), Array<boolean>(7).fill(false));
  const drills = (mine?.drills ?? template.drills).map((d, i) => ({ id: `d${i}`, ...d }));
  return { days, start: mine ? parseKey(mine.startDate) : new Date(), time, drills };
}

export default function PracticePlanScreen({ navigation, route }: Props) {
  const { overview, template: find, save: savePlan, stop } = useSkills();
  const template = find(route.params.templateId);
  if (!template) {
    return (
      <AppScreen title="Practice plan" onBack={navigation.goBack}>
        <ActivityIndicator color={colors.gold} style={{ paddingTop: 40 }} />
      </AppScreen>
    );
  }
  return <PlanForm key={template.id} template={template} active={overview?.plan ?? null} onSave={savePlan} onStop={stop} navigation={navigation} />;
}

function PlanForm({
  template,
  active,
  onSave,
  onStop,
  navigation,
}: {
  template: SkillTemplate;
  active: ActiveSkillPlan | null;
  onSave: ReturnType<typeof useSkills>['save'];
  onStop: ReturnType<typeof useSkills>['stop'];
  navigation: Props['navigation'];
}) {
  const [plan, setPlan] = useState<Draft>(() => draftFor(template, active));
  const [editing, setEditing] = useState<string | null>(null);
  const doseRef = useRef<ComponentRef<typeof TextInput>>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const isActive = active?.templateId === template.id;
  const replacing = !!active && !isActive;

  const setDrill = (id: string, patch: Partial<Drill>) =>
    setPlan((p) => ({ ...p, drills: p.drills.map((d) => (d.id === id ? { ...d, ...patch } : d)) }));
  const removeDrill = (id: string) => setPlan((p) => ({ ...p, drills: p.drills.filter((d) => d.id !== id) }));

  const addDrill = () => {
    const id = `new-${Date.now()}`;
    setPlan((p) => ({ ...p, drills: [...p.drills, { id, name: 'New drill', dose: '3 × 10' }] }));
    setEditing(id);
  };

  const submit = async () => {
    const days = plan.days.flatMap((on, i) => (on ? [i] : []));
    const drills = plan.drills.map((d) => ({ name: d.name.trim(), dose: d.dose.trim() })).filter((d) => d.name && d.dose);
    if (!days.length) return setError('Pick at least one practice day.');
    if (!drills.length) return setError('Keep at least one drill.');
    setBusy(true);
    setError(null);
    try {
      await onSave({ templateId: template.id, days, startDate: dateKey(plan.start), time: to24(formatTime(plan.time)), drills });
      navigation.navigate('Main', { screen: 'CalendarTab' });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Couldn’t save the plan. Try again.');
    } finally {
      setBusy(false);
    }
  };

  const save = () => {
    if (!replacing) return submit();
    Alert.alert(
      `Switch to ${template.name}?`,
      `Your “${active!.name}” sessions from today on are replaced. Past sessions, and any you changed, stay on your calendar.`,
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Switch plan', onPress: submit },
      ],
    );
  };

  const confirmStop = () =>
    Alert.alert('Stop this plan?', 'Its upcoming sessions are removed from your calendar. Past sessions, and any you changed, stay.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Stop plan',
        style: 'destructive',
        onPress: async () => {
          setBusy(true);
          try {
            await onStop();
            navigation.goBack();
          } catch (e) {
            setError(e instanceof Error ? e.message : 'Couldn’t stop the plan. Try again.');
          } finally {
            setBusy(false);
          }
        },
      },
    ]);

  return (
    <AppScreen
      title={template.name}
      onBack={navigation.goBack}
      bodyStyle={{ paddingHorizontal: 24, paddingTop: 18 }}
      // Editing a drill: the keyboard and the drill get the room, not the button.
      hideFooterWhileTyping
      footer={
        <>
          <FormError message={error} />
          <PrimaryButton
            label={busy ? 'Saving…' : isActive ? 'Update plan' : 'Add to calendar'}
            leadingIcon={CalendarDark}
            loading={busy}
            disabled={busy}
            onPress={save}
          />
        </>
      }
    >
      <Text style={s.focus}>{template.focus}</Text>
      <Text style={s.meta}>
        {template.weeks} weeks · {template.minutes} min a session · suggested {template.daysPerWeek} days a week
      </Text>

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
                {/* Return moves from the name to the dose, then finishes the drill. */}
                <TextInput
                  value={d.name}
                  onChangeText={(name) => setDrill(d.id, { name })}
                  style={s.editName}
                  selectionColor={colors.gold}
                  autoFocus
                  returnKeyType="next"
                  submitBehavior="submit"
                  onSubmitEditing={() => doseRef.current?.focus()}
                  accessibilityLabel="Drill name"
                />
                <TextInput
                  ref={doseRef}
                  value={d.dose}
                  onChangeText={(dose) => setDrill(d.id, { dose })}
                  style={s.editDose}
                  selectionColor={colors.gold}
                  returnKeyType="done"
                  onSubmitEditing={() => setEditing(null)}
                  accessibilityLabel="Drill dose"
                />
              </View>
            ) : (
              <View style={{ flex: 1 }}>
                <Text style={s.drillName}>{d.name}</Text>
                <Text style={s.drillDose}>{d.dose}</Text>
              </View>
            )}
            {editing === d.id && plan.drills.length > 1 ? (
              <Pressable onPress={() => removeDrill(d.id)} hitSlop={8} accessibilityLabel={`Remove ${d.name}`}>
                <TrashRed width={15} height={15} />
              </Pressable>
            ) : null}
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

      {isActive ? (
        <Pressable style={s.stop} onPress={confirmStop} disabled={busy}>
          <TrashRed width={15} height={15} />
          <Text style={s.stopText}>Stop this plan</Text>
        </Pressable>
      ) : null}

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
  focus: { fontFamily: fonts.regular, fontSize: 15, lineHeight: 22, color: colors.textWarm },
  meta: { fontFamily: fonts.regular, fontSize: 13, color: colors.textCaption, paddingTop: 6, paddingBottom: 18 },
  stop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingTop: 16 },
  stopText: { fontFamily: fonts.bold, fontSize: 14, color: colors.dangerText },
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
