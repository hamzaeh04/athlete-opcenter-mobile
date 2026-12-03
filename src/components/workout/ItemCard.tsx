import { useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

import type { ItemState, PlannedItem, RpeRating, SetLog, SkipReason } from '../../api/workoutTypes';
import { colors, fonts, goldDiagonal, radii } from '../../theme';
import { IconSquare } from '../app';
import { CheckSm, ChevronRightSm, PlayGold, Swap } from '../../assets/icons';
import { animateLayout, haptic } from '../../ux/feedback';
import type { InputDraft } from '../../state/training';

export interface SetInput {
  index: number;
  side: 'left' | 'right' | null;
  weight?: number | null;
  reps?: number | null;
  seconds?: number | null;
  distance?: number | null;
  rpe?: RpeRating | null;
}

const SKIP_REASONS: { id: SkipReason; label: string }[] = [
  { id: 'no_equipment', label: 'No equipment' },
  { id: 'injury_pain', label: 'Injury / pain' },
  { id: 'out_of_time', label: 'Ran out of time' },
  { id: 'other', label: 'Other' },
];

const RPE: { id: RpeRating; label: string }[] = [
  { id: 'easy', label: 'Too easy' },
  { id: 'right', label: 'Just right' },
  { id: 'hard', label: 'Too hard' },
];

/** "3/1/1" → "Lower 3 s · pause 1 s · lift 1 s" (v3 tempo notation); words ("Max", "X") as written. */
export function tempoText(tempo: string | null): string | null {
  if (!tempo) return null;
  const m = /^(\d)\/(\d)\/(\d|X)$/i.exec(tempo);
  if (!m) return tempo === 'X' ? 'Explosive' : tempo;
  const up = m[3].toUpperCase() === 'X' ? 'explode up' : `lift ${m[3]} s`;
  return `Lower ${m[1]} s · ${m[2] === '0' ? 'no pause' : `pause ${m[2]} s`} · ${up}`;
}

/** A weight this far above the athlete's best asks "is that right?" first (backend periodization.ts OUTLIER_RATIO). */
const OUTLIER_RATIO = 1.2;

const num = (text: string) => {
  const n = Number.parseFloat(text.replace(',', '.'));
  return Number.isFinite(n) && n >= 0 ? n : null;
};

/** Where the filled-in weight came from (for the hint under the sets). */
type FillSource = 'suggested' | 'last' | 'starting' | null;
type Side = 'left' | 'right' | null;
type Row = { index: number; isLogged: boolean; weight: Record<string, string>; reps: string };

const sidesOf = (kind: PlannedItem['kind'], rx: PlannedItem['prescription']): Side[] => (kind === 'weighted' && rx.perSide ? ['left', 'right'] : [null]);

/**
 * What each box holds: what was logged, else what was typed, else a filled-in
 * suggestion (the set before it, then the start weight; the target reps).
 * A tick saves exactly what the boxes show.
 */
function fillRows(
  item: PlannedItem,
  kind: PlannedItem['kind'],
  sets: SetLog[],
  startWeight: number | undefined,
  weights: Record<string, string>,
  reps: Record<string, string>,
): { rows: Row[]; sides: Side[] } {
  const rx = item.prescription;
  const sides = sidesOf(kind, rx);
  const targetReps = rx.unit === 'reps' && rx.target ? rx.target.max : null;
  const logged = (index: number, side: Side) => sets.find((s) => s.index === index && s.side === side);
  const rows: Row[] = [];
  const carried: Record<string, string> = Object.fromEntries(sides.map((side) => [side ?? '', startWeight != null ? String(startWeight) : '']));
  for (let index = 0; index < rx.sets; index++) {
    const isLogged = sides.every((side) => logged(index, side));
    const weight: Record<string, string> = {};
    for (const side of sides) {
      const key = `${index}:${side ?? ''}`;
      const done = logged(index, side)?.weight;
      const typed = weights[key];
      // The right side follows the left one typed in the same set.
      const fallback = side === 'right' && weights[`${index}:left`] ? weights[`${index}:left`] : carried[side ?? ''];
      weight[key] = done != null ? String(done) : (typed ?? fallback);
      if (weight[key]) carried[side ?? ''] = weight[key];
    }
    const loggedReps = logged(index, sides[0])?.reps;
    rows.push({ index, isLogged, weight, reps: loggedReps != null ? String(loggedReps) : (reps[index] ?? (targetReps != null ? String(targetReps) : '')) });
  }
  return { rows, sides };
}

/** One row's sets as logged (both sides for a unilateral lift). */
function setEntries(item: PlannedItem, kind: PlannedItem['kind'], row: Row, sides: Side[]): SetInput[] {
  const rx = item.prescription;
  const targetReps = rx.unit === 'reps' && rx.target ? rx.target.max : null;
  const weighted = kind === 'weighted';
  const repCount = num(row.reps) ?? targetReps;
  return sides.map((side) => ({
    index: row.index,
    side,
    weight: weighted ? num(row.weight[`${row.index}:${side ?? ''}`] ?? '') : null,
    reps: weighted || kind === 'reps' ? repCount : null,
    seconds: kind === 'timed' && rx.target ? rx.target.max * (rx.unit === 'min' ? 60 : 1) : null,
    distance: kind === 'distance' && rx.target ? rx.target.max : null,
  }));
}

export function ItemCard({
  item,
  state,
  section,
  readOnly = false,
  expanded,
  first,
  lastWeight,
  draft,
  onDraft,
  onExpand,
  onLog,
  onLogAll,
  onDeleteSet,
  onToggleDone,
  onSkip,
  onSwap,
  onVideo,
}: {
  item: PlannedItem;
  state: ItemState | undefined;
  section: string;
  /** A completed workout: shown as logged, nothing can change. */
  readOnly?: boolean;
  expanded: boolean;
  first: boolean;
  lastWeight?: { weight: number; reps: number | null; best?: number | null };
  /** What was typed but not logged yet (kept if the card closes or the app is killed). */
  draft?: InputDraft;
  onDraft?: (draft: InputDraft) => void;
  onExpand: () => void;
  /** One set's entries (both sides for a unilateral lift), logged together. */
  onLog: (sets: SetInput[]) => void;
  /** Ticking a weighted exercise: every set not logged yet, as filled in, then the exercise is done. */
  onLogAll: (sets: SetInput[]) => void;
  onDeleteSet: (index: number, side: 'left' | 'right' | null) => void;
  onToggleDone: (done: boolean) => void;
  onSkip: (reason: SkipReason) => void;
  onSwap?: () => void;
  onVideo: () => void;
}) {
  const done = state?.status === 'done';
  const skipped = state?.status === 'skipped';
  const name = state?.swappedTo?.name ?? item.name;
  const kind = state?.swappedTo?.kind ?? item.kind;
  const rx = item.prescription;
  const [skipping, setSkipping] = useState(false);
  // A swapped exercise has its own history: the plan's suggestion is for the original.
  const suggested = state?.swappedTo ? null : (item.suggestedWeight ?? null);
  /**
   * What fills the weight box: a ★ lift's phase weight (3RM × the week's %), else
   * the weight the athlete last logged on this exercise (any phase or cycle), else
   * the engine's starting weight for a first time.
   */
  const starting = state?.swappedTo ? (state.swappedTo.startingWeight ?? null) : (item.startingWeight ?? null);
  const startWeight = suggested ?? lastWeight?.weight ?? starting ?? undefined;
  const source: FillSource = suggested != null ? 'suggested' : lastWeight != null ? 'last' : starting != null ? 'starting' : null;

  const toggleDone = readOnly
    ? undefined
    : () => {
        if (done || kind !== 'weighted' || skipped) return onToggleDone(!done);
        // A weighted exercise is ticked with its weights: the sets not logged yet are logged as filled in.
        const { rows, sides } = fillRows(item, kind, state?.sets ?? [], startWeight, draft?.weights ?? {}, draft?.reps ?? {});
        const open = rows.filter((r) => !r.isLogged);
        const entries = open.flatMap((row) => setEntries(item, kind, row, sides));
        if (entries.some((e) => e.weight == null)) {
          // Nothing to fill a box from: open the exercise so the weight can be typed.
          haptic.error();
          onExpand();
          return;
        }
        if (!open.length) return onToggleDone(true);
        onLogAll(entries);
      };

  if (!expanded) {
    return (
      <View style={[!first && s.divided, s.compact]}>
        <Pressable onPress={toggleDone} disabled={readOnly} hitSlop={8} accessibilityRole="checkbox" accessibilityLabel={done ? `Unmark ${name}` : `Mark ${name} done`} accessibilityState={{ checked: done, disabled: readOnly }}>
          <Check checked={done} />
        </Pressable>
        <Pressable style={({ pressed }) => [s.compactBody, pressed && { opacity: 0.6 }]} onPress={onExpand}>
          <Text style={[s.compactName, (done || skipped) && s.struck]} numberOfLines={1}>
            {name}
          </Text>
          <Text style={s.compactRx}>{skipped ? 'Skipped' : rx.text}</Text>
          <ChevronRightSm width={14} height={14} />
        </Pressable>
      </View>
    );
  }

  const tempo = tempoText(item.tempo);
  // Warm-up can't be skipped (v3: "Skip Warm-Up? NOT ALLOWED").
  const canSkip = section !== 'warmup';

  return (
    <View style={[!first && s.divided]}>
      <View style={s.head}>
        <Pressable onPress={toggleDone} disabled={readOnly} hitSlop={8} accessibilityRole="checkbox" accessibilityLabel={done ? `Unmark ${name}` : `Mark ${name} done`} accessibilityState={{ checked: done, disabled: readOnly }}>
          <Check checked={done} />
        </Pressable>
        <View style={{ flex: 1 }}>
          <Text style={s.name} numberOfLines={2}>
            {name}
            {item.threeRm ? <Text style={{ color: colors.gold }}> ★</Text> : null}
          </Text>
          {item.femaleAddition ? <Text style={s.tag}>ACL / hip stability</Text> : null}
        </View>
        <IconSquare icon={PlayGold} tone="gold" onPress={onVideo} label="Form video and cues" />
        {onSwap ? <IconSquare icon={Swap} onPress={onSwap} label="Swap exercise" /> : null}
      </View>

      <View style={s.meta}>
        <Text style={s.rx}>{rx.text}</Text>
        {item.rest ? <Text style={s.metaText}>Rest {item.rest}</Text> : null}
      </View>
      {tempo ? <Text style={s.metaLine}>Tempo: {tempo}</Text> : null}
      {suggested != null && kind === 'weighted' ? (
        <Text style={s.metaLine}>
          Suggested: <Text style={s.last}>{suggested} lb</Text>
        </Text>
      ) : null}
      {lastWeight && kind === 'weighted' ? (
        <Text style={s.metaLine}>
          Last time: <Text style={s.last}>{lastWeight.weight} lb</Text>
          {lastWeight.reps ? ` × ${lastWeight.reps}` : ''}
        </Text>
      ) : null}
      {item.notes ? <Text style={s.notes}>{item.notes}</Text> : null}

      {skipped ? (
        <View style={s.skipped}>
          <Text style={s.skippedText}>Skipped · {SKIP_REASONS.find((r) => r.id === state?.skipReason)?.label}</Text>
          {readOnly ? null : (
            <Pressable onPress={() => onToggleDone(false)} hitSlop={8}>
              <Text style={s.link}>Undo</Text>
            </Pressable>
          )}
        </View>
      ) : (
        <SetRows
          item={item}
          kind={kind}
          sets={state?.sets ?? []}
          startWeight={startWeight}
          source={source}
          best={lastWeight?.best ?? null}
          readOnly={readOnly} draft={draft} onDraft={onDraft} onLog={onLog} onDelete={onDeleteSet} />
      )}

      {state?.skipReason === 'injury_pain' ? (
        <Text style={s.disclaimer}>
          If this keeps hurting, stop and tell your coach or a trainer. This is not medical advice. Consult a qualified professional.
        </Text>
      ) : null}

      {canSkip && !skipped && !readOnly ? (
        skipping ? (
          <View style={s.reasons}>
            <Text style={s.reasonsLabel}>Skip because…</Text>
            <View style={s.reasonRow}>
              {SKIP_REASONS.map((r) => (
                <Pressable
                  key={r.id}
                  style={({ pressed }) => [s.reason, pressed && { opacity: 0.6 }]}
                  onPress={() => {
                    setSkipping(false);
                    onSkip(r.id);
                  }}
                >
                  <Text style={s.reasonText}>{r.label}</Text>
                </Pressable>
              ))}
              <Pressable
                onPress={() => {
                  animateLayout();
                  setSkipping(false);
                }}
                style={({ pressed }) => [s.reason, pressed && { opacity: 0.6 }]}
              >
                <Text style={[s.reasonText, { color: colors.textMuted }]}>Cancel</Text>
              </Pressable>
            </View>
          </View>
        ) : (
          <Pressable
            onPress={() => {
              haptic.select();
              animateLayout();
              setSkipping(true);
            }}
            hitSlop={8}
            style={{ alignSelf: 'flex-start', paddingTop: 10, paddingLeft: 36 }}
          >
            <Text style={s.skipLink}>Skip exercise</Text>
          </Pressable>
        )
      ) : null}
    </View>
  );
}

/** One row per prescribed set: inputs for weighted and rep work, a tick for timed, distance and drills. */
function SetRows({
  item,
  kind,
  sets,
  startWeight: lastWeight,
  source,
  best,
  readOnly,
  draft,
  onDraft,
  onLog,
  onDelete,
}: {
  item: PlannedItem;
  kind: PlannedItem['kind'];
  sets: SetLog[];
  /** The first set's filled-in weight: the phase suggestion, else last time's, else the starting weight. */
  startWeight?: number;
  source: FillSource;
  /** The heaviest weight logged on this exercise: a much heavier entry is double-checked (a typo like 1350). */
  best: number | null;
  readOnly: boolean;
  draft?: InputDraft;
  onDraft?: (draft: InputDraft) => void;
  onLog: (sets: SetInput[]) => void;
  onDelete: (index: number, side: 'left' | 'right' | null) => void;
}) {
  const rx = item.prescription;
  const sides = sidesOf(kind, rx);
  const [weights, setWeightsState] = useState<Record<string, string>>(() => draft?.weights ?? {});
  const [reps, setRepsState] = useState<Record<string, string>>(() => draft?.reps ?? {});
  /** Weight boxes left empty when ✓ was tapped (nothing to fill them from). */
  const [missing, setMissing] = useState<Set<string>>(() => new Set());
  const setWeight = (key: string, value: string) => {
    const next = { ...weights, [key]: value };
    setWeightsState(next);
    onDraft?.({ weights: next, reps });
    if (missing.has(key)) setMissing((m) => new Set([...m].filter((k) => k !== key)));
  };
  const setRep = (index: number, value: string) => {
    const next = { ...reps, [index]: value };
    setRepsState(next);
    onDraft?.({ weights, reps: next });
  };
  const showsWeight = kind === 'weighted';
  const showsReps = kind === 'weighted' || kind === 'reps';
  // The RPE prompt follows each ★ working set until it's answered (v3 RPE feedback).
  const awaitingRpe = item.threeRm && !readOnly ? sets.find((s) => s.rpe == null && (s.side === null || s.side === 'right')) : undefined;

  // What each box holds (see fillRows); a tick saves exactly what the boxes show.
  const { rows } = fillRows(item, kind, sets, lastWeight, weights, reps);
  const nextIndex = rows.find((r) => !r.isLogged)?.index ?? null;

  const log = (row: (typeof rows)[number]) => {
    if (showsWeight) {
      const empty = sides.map((side) => `${row.index}:${side ?? ''}`).filter((key) => num(row.weight[key] ?? '') == null);
      if (empty.length) {
        haptic.error();
        setMissing(new Set(empty));
        return;
      }
    }
    const send = () => onLog(setEntries(item, kind, row, sides));
    const heaviest = showsWeight ? Math.max(...sides.map((side) => num(row.weight[`${row.index}:${side ?? ''}`] ?? '') ?? 0)) : 0;
    if (best != null && best > 0 && heaviest > best * OUTLIER_RATIO) {
      haptic.warning();
      Alert.alert(`${heaviest} lb, is that right?`, `That's well above your best of ${best} lb on this exercise.`, [
        { text: 'Fix it', style: 'cancel' },
        { text: 'Yes, log it', onPress: send },
      ]);
      return;
    }
    send();
  };

  return (
    <View style={{ paddingLeft: 36, paddingTop: 12, gap: 6 }}>
      <View style={s.headRow}>
        <Text style={[s.colHead, s.setCol]}>SET</Text>
        {showsWeight
          ? sides.map((side) => (
              <Text key={side ?? 'w'} style={[s.colHead, s.flexCol]}>
                {side ? `${side === 'left' ? 'LEFT' : 'RIGHT'} LB` : 'WEIGHT (LB)'}
              </Text>
            ))
          : null}
        <Text style={[s.colHead, s.flexCol]}>{showsReps ? 'REPS' : 'TARGET'}</Text>
        <Text style={[s.colHead, s.doneCol]}>DONE</Text>
      </View>

      {rows.map((row) => {
        const isNext = row.index === nextIndex && !readOnly;
        return (
          <View key={row.index} style={[s.setRow, row.isLogged && s.setRowDone, isNext && s.setRowNext]}>
            <Text style={[s.setLabel, s.setCol, row.isLogged && { color: colors.gold }]}>{row.index + 1}</Text>
            {showsWeight
              ? sides.map((side) => {
                  const key = `${row.index}:${side ?? ''}`;
                  return row.isLogged || readOnly ? (
                    <Text key={key} style={[s.cell, s.flexCol, row.isLogged && s.cellDone]}>
                      {row.weight[key] || '—'}
                    </Text>
                  ) : (
                    <TextInput
                      key={key}
                      value={row.weight[key]}
                      onChangeText={(v) => setWeight(key, v)}
                      placeholder="lb"
                      placeholderTextColor={colors.textDim}
                      keyboardType="decimal-pad"
                      returnKeyType="done"
                      selectTextOnFocus
                      selectionColor={colors.gold}
                      style={[s.input, s.flexCol, missing.has(key) && s.inputMissing]}
                      accessibilityLabel={`Set ${row.index + 1}${side ? ` ${side}` : ''} weight in pounds`}
                    />
                  );
                })
              : null}
            {showsReps ? (
              row.isLogged || readOnly ? (
                <Text style={[s.cell, s.flexCol, row.isLogged && s.cellDone]}>{row.reps || '—'}</Text>
              ) : (
                <TextInput
                  value={row.reps}
                  onChangeText={(v) => setRep(row.index, v)}
                  placeholder="reps"
                  placeholderTextColor={colors.textDim}
                  keyboardType="number-pad"
                  returnKeyType="done"
                  selectTextOnFocus
                  selectionColor={colors.gold}
                  style={[s.input, s.flexCol]}
                  accessibilityLabel={`Set ${row.index + 1} reps`}
                />
              )
            ) : (
              <Text style={[s.cell, s.flexCol, row.isLogged && s.cellDone]}>
                {rx.target ? `${rx.target.max} ${rx.unit === 'reps' ? 'reps' : rx.unit}${rx.perSide ? ' each' : ''}` : rx.text}
              </Text>
            )}
            <Pressable
              onPress={() => (row.isLogged ? sides.forEach((side) => onDelete(row.index, side)) : log(row))}
              disabled={readOnly}
              hitSlop={8}
              style={s.doneCol}
              accessibilityRole="button"
              accessibilityLabel={row.isLogged ? `Undo set ${row.index + 1}` : `Log set ${row.index + 1}`}
            >
              <Check checked={row.isLogged} highlight={isNext} />
            </Pressable>
          </View>
        );
      })}

      {missing.size ? <Text style={s.missingText}>Enter the weight you lifted, then tap ✓.</Text> : null}
      {!readOnly && nextIndex !== null ? (
        <Text style={s.help}>
          {showsWeight
            ? source === 'suggested'
              ? 'Filled in with your suggested weight. Change any number, then tap ✓ to log it. Tap a gold ✓ to undo.'
              : source === 'last'
              ? 'Filled in from last time and your previous set. Change any number, then tap ✓ to log it. Tap a gold ✓ to undo.'
              : source === 'starting'
              ? 'A starting weight for your first time. Change it to what you lift, then tap ✓; we’ll fill in yours next time.'
              : 'Type the weight you lift. Later sets copy it; change any number, then tap ✓ to log it.'
            : 'Tap ✓ when the set is done. Tap a gold ✓ to undo.'}
        </Text>
      ) : null}

      {awaitingRpe ? (
        <View style={s.rpe}>
          <Text style={s.rpeTitle}>How was set {awaitingRpe.index + 1}?</Text>
          <View style={s.rpeRow}>
            {RPE.map((r) => (
              <Pressable
                key={r.id}
                style={({ pressed }) => [s.rpeBtn, pressed && { backgroundColor: colors.goldTint, borderColor: colors.gold }]}
                onPress={() => onLog(sets.filter((set) => set.index === awaitingRpe.index).map((set) => ({ ...set, rpe: r.id })))}
              >
                <Text style={s.rpeText}>{r.label}</Text>
              </Pressable>
            ))}
          </View>
        </View>
      ) : null}
      {item.threeRm && sets.some((set) => set.index === 0 && set.rpe === 'hard') ? (
        <Text style={s.notes}>That felt like max effort. Lower the weight for the remaining sets — safety first.</Text>
      ) : null}
    </View>
  );
}

/** The tick box; `highlight` marks the next set to do. */
function Check({ checked, highlight = false }: { checked: boolean; highlight?: boolean }) {
  return checked ? (
    <LinearGradient {...goldDiagonal} style={[s.check, { borderColor: colors.gold }]}>
      <CheckSm width={14} height={14} />
    </LinearGradient>
  ) : (
    <View style={[s.check, highlight && { borderColor: colors.gold }]} />
  );
}

const s = StyleSheet.create({
  divided: { borderTopWidth: 1, borderTopColor: colors.divider, marginTop: 14 },
  compact: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingTop: 12 },
  compactBody: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 4 },
  compactName: { flex: 1, fontFamily: fonts.regular, fontSize: 15, color: colors.text },
  struck: { color: colors.textHint, textDecorationLine: 'line-through' },
  compactRx: { fontFamily: fonts.regular, fontSize: 13, color: colors.textHint },

  head: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingTop: 14 },
  name: { fontFamily: fonts.bold, fontSize: 16, color: colors.text },
  tag: { fontFamily: fonts.semibold, fontSize: 11, color: colors.practice, paddingTop: 2 },
  meta: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingLeft: 36, paddingTop: 10 },
  rx: { fontFamily: fonts.extrabold, fontSize: 15, color: colors.gold },
  metaText: { fontFamily: fonts.regular, fontSize: 13, color: colors.textMuted },
  metaLine: { fontFamily: fonts.regular, fontSize: 13, color: colors.textMuted, paddingLeft: 36, paddingTop: 4 },
  last: { fontFamily: fonts.bold, color: colors.text },
  notes: { fontFamily: fonts.regular, fontSize: 12, lineHeight: 17, color: colors.textHint, paddingLeft: 36, paddingTop: 6 },

  headRow: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 6 },
  colHead: { fontFamily: fonts.bold, fontSize: 10, letterSpacing: 1, color: colors.textDim, textAlign: 'center' },
  setCol: { width: 24, textAlign: 'center' },
  flexCol: { flex: 1 },
  doneCol: { width: 36, alignItems: 'center' },
  setRow: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 6, borderRadius: radii.md, borderWidth: 1, borderColor: 'transparent' },
  setRowDone: { backgroundColor: colors.goldTint },
  setRowNext: { borderColor: colors.goldBorder },
  setLabel: { fontFamily: fonts.bold, fontSize: 13, color: colors.textCaption },
  cell: { height: 42, lineHeight: 42, textAlign: 'center', fontFamily: fonts.regular, fontSize: 15, color: colors.textSoft },
  cellDone: { fontFamily: fonts.bold, color: colors.text },
  inputMissing: { borderColor: colors.danger },
  missingText: { fontFamily: fonts.semibold, fontSize: 12, color: colors.dangerText, paddingTop: 2 },
  help: { fontFamily: fonts.regular, fontSize: 12, lineHeight: 17, color: colors.textHint, paddingTop: 4 },
  input: {
    flex: 1,
    height: 42,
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
  inputDone: { borderColor: 'rgba(212,160,23,0.4)', color: colors.textSoft },
  tickText: { flex: 1, fontFamily: fonts.regular, fontSize: 14, color: colors.textMuted },

  rpe: { padding: 12, borderRadius: radii.md, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.goldBorder, gap: 8 },
  rpeTitle: { fontFamily: fonts.bold, fontSize: 13, color: colors.text },
  rpeRow: { flexDirection: 'row', gap: 8 },
  rpeBtn: { flex: 1, height: 36, borderRadius: 10, borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' },
  rpeText: { fontFamily: fonts.semibold, fontSize: 13, color: colors.text },

  skipped: { flexDirection: 'row', justifyContent: 'space-between', paddingLeft: 36, paddingTop: 10 },
  skippedText: { fontFamily: fonts.regular, fontSize: 13, color: colors.textMuted },
  link: { fontFamily: fonts.bold, fontSize: 13, color: colors.gold },
  skipLink: { fontFamily: fonts.semibold, fontSize: 13, color: colors.textMuted },
  disclaimer: { fontFamily: fonts.regular, fontSize: 12, lineHeight: 17, color: colors.warning, paddingLeft: 36, paddingTop: 8 },
  reasons: { paddingLeft: 36, paddingTop: 10, gap: 8 },
  reasonsLabel: { fontFamily: fonts.semibold, fontSize: 12, color: colors.textMuted },
  reasonRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  reason: { paddingHorizontal: 12, height: 32, borderRadius: 16, borderWidth: 1, borderColor: colors.border, justifyContent: 'center' },
  reasonText: { fontFamily: fonts.semibold, fontSize: 13, color: colors.text },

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
