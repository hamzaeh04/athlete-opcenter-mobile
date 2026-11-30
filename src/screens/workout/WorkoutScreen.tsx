import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';

import type { RootStackParamList } from '../../navigation/types';
import { colors, fonts, goldDiagonal, goldHorizontal, radii } from '../../theme';
import { PrimaryButton } from '../../components/ui';
import { AppScreen, Card, GlowCard, GoldButton, IconSquare, LinkText } from '../../components/app';
import { Segmented } from '../../components/onboarding';
import { useOnboarding } from '../../state/onboarding';
import {
  Equipment,
  Exercise,
  Phase,
  PHASE_DAYS,
  phaseDaysDone,
  phaseLabel,
  PHASES,
  Section,
  TODAY,
  unlockedPhaseIndex,
  useWorkout,
} from '../../state/workout';
import {
  ArmCareSm,
  BoltGoldMd,
  CheckGreenSm,
  CheckSm,
  ChevronDownSm,
  ChevronRight,
  ChevronRightSm,
  LockSm,
  PlayGold,
  Swap,
  Timer,
} from '../../assets/icons';

type Props = NativeStackScreenProps<RootStackParamList, 'Workout'>;

export default function WorkoutScreen({ navigation }: Props) {
  const workout = useWorkout();
  const { state } = workout;
  const { state: profile } = useOnboarding();
  const throwsBall = profile.sports.length === 0 || profile.sports.some((s) => s === 'baseball' || s === 'softball');

  const [open, setOpen] = useState<string>(() => firstIncomplete(TODAY.sections, state.done)?.id ?? 'strength');
  const [current, setCurrent] = useState<string | undefined>(() => firstPending(TODAY.sections.find((s) => s.id === open), state.done));

  useEffect(() => workout.start(), []); // eslint-disable-line react-hooks/exhaustive-deps

  const toggleSection = (section: Section) => {
    if (open === section.id) {
      setOpen('');
      return;
    }
    setOpen(section.id);
    setCurrent(firstPending(section, state.done));
  };

  const finish = () => {
    const summary = workout.finish();
    navigation.replace('WorkoutComplete', summary);
  };

  return (
    <AppScreen
      title={TODAY.title}
      onBack={navigation.goBack}
      right={<ElapsedTimer startedAt={state.startedAt} />}
      bodyStyle={{ gap: 8 }}
      footer={<PrimaryButton label="Finish workout" onPress={finish} />}
    >
      <Segmented<Equipment>
        height={32}
        fontSize={13}
        options={[
          { value: 'full', label: 'Full Gym' },
          { value: 'home', label: 'Home Gym' },
          { value: 'bodyweight', label: 'Bodyweight' },
        ]}
        value={state.equipment}
        onChange={workout.setEquipment}
      />
      <PhaseSelector value={state.phase} daysCompleted={state.daysCompleted} onChange={workout.setPhase} />
      <PhaseProgress phase={state.phase} daysCompleted={state.daysCompleted} />

      <GlowCard style={s.banner}>
        <BoltGoldMd width={20} height={20} />
        <Text style={s.bannerText}>
          <Text style={{ fontFamily: fonts.extrabold }}>3RM test due</Text>
          <Text style={{ color: colors.textMuted }}> — every 2 months</Text>
        </Text>
        <GoldButton label="Test now" height={36} radius={10} fontSize={13} onPress={() => navigation.navigate('ThreeRMTest')} />
      </GlowCard>

      {throwsBall ? (
        <View style={s.armRow}>
          <View style={s.armLeft}>
            <ArmCareSm width={16} height={16} />
            <Text style={s.armText}>Pre-activity arm care</Text>
          </View>
          <LinkText onPress={() => navigation.navigate('ArmCare')}>Open</LinkText>
        </View>
      ) : null}

      {TODAY.sections.map((section) => {
        const doneCount = section.exercises.filter((e) => state.done[e.id]).length;
        const complete = doneCount === section.exercises.length;
        const expanded = open === section.id;
        return (
          <Card key={section.id} style={[s.section, expanded && { borderColor: 'rgba(212,160,23,0.4)' }]}>
            <Pressable style={s.sectionHead} onPress={() => toggleSection(section)} accessibilityState={{ expanded }}>
              <Text style={s.sectionTitle}>
                {section.name} <Text style={s.sectionCount}>· {section.exercises.length}</Text>
              </Text>
              <View style={s.progress}>
                <Text style={[s.progressText, complete && { color: colors.success }]}>
                  {doneCount}/{section.exercises.length}
                </Text>
                {complete ? <CheckGreenSm width={14} height={14} /> : null}
                {expanded ? <ChevronDownSm width={16} height={16} /> : <ChevronRight width={16} height={16} />}
              </View>
            </Pressable>

            {expanded
              ? section.exercises.map((ex, i) =>
                  ex.id === current ? (
                    <CurrentExercise
                      key={ex.id}
                      exercise={ex}
                      first={i === 0}
                      onSwap={() => navigation.navigate('SwapExercise', { exerciseId: ex.id })}
                      onVideo={() => navigation.navigate('FormVideo', { exerciseId: ex.id })}
                    />
                  ) : (
                    <CompactExercise key={ex.id} exercise={ex} onOpen={() => setCurrent(ex.id)} />
                  ),
                )
              : null}
          </Card>
        );
      })}
    </AppScreen>
  );
}

function CurrentExercise({ exercise, first, onSwap, onVideo }: { exercise: Exercise; first: boolean; onSwap: () => void; onVideo: () => void }) {
  const { state, toggleDone, setWeight } = useWorkout();
  const [focused, setFocused] = useState<number | null>(null);
  const done = !!state.done[exercise.id];
  const name = state.swaps[exercise.id] ?? exercise.name;

  return (
    <View style={[!first && s.divided]}>
      <View style={s.currentHead}>
        <Pressable onPress={() => toggleDone(exercise.id)} hitSlop={8} accessibilityRole="checkbox" accessibilityState={{ checked: done }}>
          <Check checked={done} />
        </Pressable>
        <Text style={s.currentName} numberOfLines={1}>
          {name}
        </Text>
        <IconSquare icon={PlayGold} tone="gold" onPress={onVideo} label="Form video" />
        <IconSquare icon={Swap} onPress={onSwap} label="Swap exercise" />
      </View>
      <View style={s.rx}>
        <Text style={s.rxText}>{exercise.prescription}</Text>
        {exercise.recommended ? (
          <Text style={s.rxText}>
            Rec: <Text style={s.rec}>{exercise.recommended} lb</Text>
          </Text>
        ) : null}
      </View>
      {exercise.weighted ? (
        <View style={s.sets}>
          {Array.from({ length: exercise.sets }, (_, i) => {
            const value = state.weights[exercise.id]?.[i] ?? '';
            const isFocused = focused === i;
            return (
              <View key={i} style={{ flex: 1 }}>
                <Text style={s.setLabel}>S{i + 1} (lb)</Text>
                <View style={[s.setRing, isFocused && { borderColor: 'rgba(212,160,23,0.12)' }]}>
                  <TextInput
                    value={value}
                    onChangeText={(v) => setWeight(exercise.id, i, v)}
                    onFocus={() => setFocused(i)}
                    onBlur={() => setFocused(null)}
                    placeholder="—"
                    placeholderTextColor={colors.textDim}
                    keyboardType="decimal-pad"
                    selectionColor={colors.gold}
                    style={[s.setInput, isFocused && { borderColor: colors.gold }]}
                  />
                </View>
              </View>
            );
          })}
        </View>
      ) : null}
    </View>
  );
}

function CompactExercise({ exercise, onOpen }: { exercise: Exercise; onOpen: () => void }) {
  const { state, toggleDone } = useWorkout();
  const done = !!state.done[exercise.id];
  return (
    <View style={[s.divided, s.compact]}>
      <Pressable onPress={() => toggleDone(exercise.id)} hitSlop={8} accessibilityRole="checkbox" accessibilityState={{ checked: done }}>
        <Check checked={done} />
      </Pressable>
      <Pressable style={s.compactBody} onPress={onOpen}>
        <Text style={[s.compactName, done && s.struck]} numberOfLines={1}>
          {state.swaps[exercise.id] ?? exercise.name}
        </Text>
        <Text style={s.compactRx}>{exercise.prescription}</Text>
        <ChevronRightSm width={14} height={14} />
      </Pressable>
    </View>
  );
}

function Check({ checked }: { checked: boolean }) {
  return checked ? (
    <LinearGradient {...goldDiagonal} style={[s.check, { borderColor: colors.gold }]}>
      <CheckSm width={14} height={14} />
    </LinearGradient>
  ) : (
    <View style={s.check} />
  );
}

/** Phase tabs; phases past the unlocked one show a lock and can't be selected. */
function PhaseSelector({ value, daysCompleted, onChange }: { value: Phase; daysCompleted: number; onChange: (p: Phase) => void }) {
  const unlocked = unlockedPhaseIndex(daysCompleted);
  return (
    <View style={s.phaseWrap}>
      {PHASES.map((p, i) => {
        const locked = i > unlocked;
        if (p.id === value) {
          return (
            <LinearGradient key={p.id} {...goldDiagonal} style={s.phaseOpt}>
              <Text style={[s.phaseText, s.phaseTextOn]}>{p.label}</Text>
            </LinearGradient>
          );
        }
        return (
          <Pressable
            key={p.id}
            disabled={locked}
            onPress={() => onChange(p.id)}
            style={s.phaseOpt}
            accessibilityState={{ disabled: locked }}
            accessibilityLabel={locked ? `${p.label}, locked` : p.label}
          >
            {locked ? <LockSm width={12} height={12} /> : null}
            <Text style={[s.phaseText, locked && { color: colors.textFaint }]}>{p.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/** Day X of 60 for the selected phase, and how long until the next phase unlocks. */
function PhaseProgress({ phase, daysCompleted }: { phase: Phase; daysCompleted: number }) {
  const done = phaseDaysDone(phase, daysCompleted);
  const index = PHASES.findIndex((p) => p.id === phase);
  const next = PHASES[index + 1];
  const complete = done >= PHASE_DAYS;
  const day = complete ? PHASE_DAYS : done + 1;
  const note = complete
    ? next
      ? `${next.label} unlocked`
      : 'Phase complete'
    : next
      ? `${PHASE_DAYS - done} days to unlock ${next.label}`
      : `${PHASE_DAYS - done} days left`;

  return (
    <View style={s.phaseCard}>
      <View style={s.progressHead}>
        <Text style={s.progressDay}>
          {phaseLabel(phase)} · Day {day}
          <Text style={s.progressOf}> / {PHASE_DAYS}</Text>
        </Text>
        <Text style={[s.progressNote, complete && { color: colors.success }]}>{note}</Text>
      </View>
      <View style={s.progressTrack}>
        <LinearGradient {...goldHorizontal} style={[s.progressFill, { width: `${(done / PHASE_DAYS) * 100}%` }]} />
      </View>
    </View>
  );
}

function ElapsedTimer({ startedAt }: { startedAt: number | null }) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  const secs = startedAt ? Math.max(0, Math.floor((now - startedAt) / 1000)) : 0;
  const label = `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`;
  return (
    <View style={s.timer}>
      <Timer width={16} height={16} />
      <Text style={s.timerText}>{label}</Text>
    </View>
  );
}

function firstIncomplete(sections: Section[], done: Record<string, boolean>) {
  return sections.find((s) => s.exercises.some((e) => !done[e.id]));
}

function firstPending(section: Section | undefined, done: Record<string, boolean>) {
  return section?.exercises.find((e) => !done[e.id])?.id ?? section?.exercises[0]?.id;
}

const s = StyleSheet.create({
  phaseWrap: {
    flexDirection: 'row',
    gap: 4,
    padding: 3,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.divider,
    borderRadius: radii.input,
  },
  phaseOpt: { flex: 1, height: 32, borderRadius: 10, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4 },
  phaseText: { fontFamily: fonts.semibold, fontSize: 13, color: colors.textMuted },
  phaseTextOn: { fontFamily: fonts.extrabold, color: colors.bg },
  phaseCard: {
    paddingHorizontal: 14,
    paddingVertical: 12,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.divider,
    borderRadius: radii.card,
  },
  progressHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingBottom: 8 },
  progressDay: { fontFamily: fonts.extrabold, fontSize: 14, color: colors.text },
  progressOf: { fontFamily: fonts.semibold, color: colors.textDim },
  progressNote: { fontFamily: fonts.regular, fontSize: 12, color: colors.textCaption },
  progressTrack: { height: 8, borderRadius: 4, backgroundColor: colors.divider, overflow: 'hidden' },
  progressFill: { height: 8, borderRadius: 4 },
  timer: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  timerText: { fontFamily: fonts.extrabold, fontSize: 15, color: colors.gold, fontVariant: ['tabular-nums'] },

  banner: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, paddingVertical: 12 },
  bannerText: { flex: 1, fontFamily: fonts.regular, fontSize: 14, color: colors.gold },

  armRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  armLeft: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  armText: { fontFamily: fonts.regular, fontSize: 14, color: colors.textSoft },

  section: { paddingHorizontal: 16, paddingVertical: 12 },
  sectionHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  sectionTitle: { fontFamily: fonts.extrabold, fontSize: 16, color: colors.text },
  sectionCount: { fontFamily: fonts.semibold, color: colors.textDim },
  progress: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  progressText: { fontFamily: fonts.regular, fontSize: 13, color: colors.textCaption },

  divided: { borderTopWidth: 1, borderTopColor: colors.divider, marginTop: 14 },
  currentHead: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingTop: 14 },
  currentName: { flex: 1, fontFamily: fonts.bold, fontSize: 16, color: colors.text },
  rx: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingLeft: 36, paddingTop: 10 },
  rxText: { fontFamily: fonts.regular, fontSize: 13, color: colors.textMuted },
  rec: { fontFamily: fonts.extrabold, fontSize: 15, color: colors.gold },
  sets: { flexDirection: 'row', gap: 8, paddingLeft: 36, paddingTop: 10 },
  setLabel: { fontFamily: fonts.bold, fontSize: 11, color: colors.textCaption, paddingBottom: 6 },
  // 4px focus ring: shadow-[0_0_0_4px_rgba(212,160,23,0.12)]
  setRing: { margin: -4, borderWidth: 4, borderColor: 'transparent', borderRadius: 16 },
  setInput: {
    height: 44,
    borderRadius: radii.md,
    backgroundColor: colors.input,
    borderWidth: 1,
    borderColor: colors.border,
    textAlign: 'center',
    fontFamily: fonts.regular,
    fontSize: 15,
    color: colors.text,
    padding: 0,
  },

  compact: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingTop: 12 },
  compactBody: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 4 },
  compactName: { flex: 1, fontFamily: fonts.regular, fontSize: 15, color: colors.text },
  struck: { color: colors.textHint, textDecorationLine: 'line-through' },
  compactRx: { fontFamily: fonts.regular, fontSize: 13, color: colors.textHint },

  check: {
    width: 24,
    height: 24,
    borderRadius: 7,
    borderWidth: 2,
    borderColor: colors.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
