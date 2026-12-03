import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Keyboard, Pressable, StyleSheet, Text, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';

import type { RootStackParamList } from '../../navigation/types';
import type { Environment, PlannedSection, Session, SessionSummary } from '../../api/workoutTypes';
import { colors, fonts, radii } from '../../theme';
import { FormError, OutlineButton, PrimaryButton } from '../../components/ui';
import { AppScreen, Card, LinkText } from '../../components/app';
import { Segmented } from '../../components/onboarding';
import { ItemCard } from '../../components/workout/ItemCard';
import { RestTimer } from '../../components/workout/RestTimer';
import { SkeletonCard } from '../../components/Skeleton';
import { animateLayout, haptic, useDelayedFlag } from '../../ux/feedback';
import { useSession, errorMessage } from '../../state/session';
import { useTraining, type RestState } from '../../state/training';
import { canContinue, hasWork, progressOf, summarize } from '../../sync/summary';
import { canEdit } from '../../sync/reducer';
import { ArmCareSm, CheckGreenSm, ChevronDownSm, ChevronRight, LockSm, Timer } from '../../assets/icons';

type Props = NativeStackScreenProps<RootStackParamList, 'Workout'>;

/** "Monday, Dec 7" for the lead-in note. */
const startLabel = (date: string) =>
  new Date(`${date}T12:00:00Z`).toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric', timeZone: 'UTC' });

export default function WorkoutScreen({ navigation, route }: Props) {
  const training = useTraining();
  const { me, updateProfile } = useSession();
  const profile = me?.profile;
  // Fixed when the screen opens: a workout that runs past midnight stays on the day it began.
  const [date] = useState(() => route.params?.date ?? training.today);
  const day = training.days[date];
  const [loading, setLoading] = useState(!day);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const [current, setCurrent] = useState<string | null>(null);
  // The rest timer is kept on the phone too: killing the app mid-rest brings it back running.
  const [rest, setRestState] = useState<{ endsAt: number; total: number } | null>(() => training.restFor(route.params?.date ?? training.today));
  const setRest = useCallback(
    (next: RestState | null | ((r: RestState | null) => RestState | null)) =>
      setRestState((current) => {
        const value = typeof next === 'function' ? next(current) : next;
        training.saveRest(date, value);
        return value;
      }),
    [training, date],
  );
  const [finishing, setFinishing] = useState(false);
  const [editing, setEditing] = useState(false);

  useEffect(() => {
    let active = true;
    training
      .load(date)
      .then(() => active && setLoadError(null))
      .catch((e) => active && setLoadError(errorMessage(e)))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
    // Load once per date; the provider keeps it current afterwards.
  }, [date]); // eslint-disable-line react-hooks/exhaustive-deps

  const session = day?.session ?? null;
  const plan = session?.plan ?? day?.plan ?? null;

  // Opening a workout doesn't start it: looking at today's plan shouldn't leave an
  // unfinished session behind. "Start workout" or the first set does. The rest-day
  // bonus is the exception: its button is the decision, and its plan comes with the start.
  const started = useRef<string | null>(null);
  const bonus = !!route.params?.bonus;
  useEffect(() => {
    if (!day || session || started.current === date) return;
    if (!bonus || !day.restDay) return;
    started.current = date;
    training.dispatch(date, { type: 'session.start', environment: plan?.environment ?? profile?.environment ?? 'full', bonus: day.restDay || undefined });
  }, [day, session, plan, date, bonus, profile?.environment, training]);

  const warmupDone = useMemo(() => {
    const warmup = plan?.sections.find((s) => s.key === 'warmup');
    return !warmup || warmup.items.every((i) => session?.items[i.key]?.status === 'done');
  }, [plan, session]);

  // Resume where the athlete left off: the first section and item not done yet.
  const resumeSection = plan?.sections.find((s) => s.items.some((i) => !isFinished(session, i.key)));
  const openKey = open ?? resumeSection?.key ?? plan?.sections[0]?.key ?? null;
  const openSection = plan?.sections.find((s) => s.key === openKey);
  const currentKey = current ?? openSection?.items.find((i) => !isFinished(session, i.key))?.key ?? openSection?.items[0]?.key ?? null;

  const isLocked = useCallback((section: PlannedSection) => !warmupDone && (section.key === 'lift' || section.key === 'speed'), [warmupDone]);
  const endRest = useCallback(() => setRest(null), [setRest]);
  // Only worth a banner when it lasts: a sync that lands in a second shouldn't flash one on every set.
  const slowSync = useDelayedFlag(training.pending > 0, 2500);

  if (loading || (!day && !loadError)) {
    return (
      <AppScreen title="Workout" onBack={navigation.goBack} bodyStyle={{ gap: 10 }}>
        <SkeletonCard rows={1} style={{ height: 70 }} />
        <SkeletonCard rows={2} />
        <SkeletonCard rows={4} />
        <SkeletonCard rows={2} />
      </AppScreen>
    );
  }

  if (bonus && !session && !loadError) {
    return (
      <AppScreen title="Bonus Mobility" onBack={navigation.goBack}>
        <ActivityIndicator color={colors.gold} style={{ marginTop: 60 }} />
      </AppScreen>
    );
  }

  if (!plan || (day?.restDay && !session)) {
    return (
      <RestDay
        error={loadError}
        offline={!!day?.offline}
        onBack={navigation.goBack}
        onBonus={() => navigation.setParams({ bonus: true })}
        bonusAvailable={!loadError}
      />
    );
  }

  const throwsBall = plan.sport === 'baseball' || plan.sport === 'softball';
  const finished = session?.status === 'completed';
  // Continuing a finished workout (same day): it works like an open one until "Finish workout".
  const continuing = finished && !!session?.resumedAt;
  // A finished workout opens view-only; "Edit" (for 7 days) unlocks corrections.
  const completed = finished && !editing && !continuing;
  // Finished today: "Resume workout" picks it back up (until midnight).
  const resumable = completed && canContinue(session, training.today);
  const notToday = date !== training.today;
  // Where the athlete is in the cycle (the server's view; the offline pack's when offline).
  const phase = day?.program ?? null;

  const setEnvironment = (environment: Environment) => {
    if (finished) return;
    animateLayout();
    training.dispatch(date, { type: 'session.environment', environment });
    // Remembered for the next workouts too.
    updateProfile({ environment }).catch(() => undefined);
  };

  const ask = (title: string, message: string, stay: string, go: string, destructive = false) =>
    new Promise<boolean>((resolve) =>
      Alert.alert(title, message, [
        { text: stay, style: 'cancel', onPress: () => resolve(false) },
        { text: go, style: destructive ? 'destructive' : 'default', onPress: () => resolve(true) },
      ]),
    );

  const resume = () => {
    haptic.tap();
    animateLayout();
    training.dispatch(date, { type: 'session.resume' });
    // Open at the first exercise not done yet.
    setOpen(null);
    setCurrent(null);
  };

  const finish = async () => {
    if (!session) {
      haptic.tap();
      training.dispatch(date, { type: 'session.start', environment: plan.environment });
      return;
    }
    if (editing) {
      // Corrections are saved as they're made; the server recalculates the summary and weights.
      haptic.success();
      animateLayout();
      setEditing(false);
      return;
    }
    if (completed) {
      navigation.goBack();
      return;
    }
    if (!hasWork(session)) {
      // Nothing to save: offer to drop it rather than record an empty workout.
      if (await ask('Nothing logged yet', 'Log a set or tick an exercise to save this workout.', 'Keep training', 'Discard workout', true)) {
        training.discard(date);
        navigation.goBack();
      }
      return;
    }
    if (!summarize(session, new Map(), new Date()).counted) {
      const { finished, total } = progressOf(session);
      const go = await ask(
        'Finish early?',
        `${finished} of ${total} exercises done. A workout counts toward your streak once the warm-up, 2 main lifts and the cool-down are done. What you logged is saved either way.`,
        'Keep going',
        'Finish anyway',
      );
      if (!go) {
        animateLayout();
        setOpen(null);
        setCurrent(null);
        return;
      }
    }
    setFinishing(true);
    setRest(null);
    const summary: SessionSummary | null = await training.complete(date);
    setFinishing(false);
    haptic.success();
    navigation.replace('WorkoutComplete', {
      minutes: summary?.minutes ?? 0,
      sets: summary?.sets ?? 0,
      volume: summary?.volume ?? 0,
      prs: (summary?.prs ?? []).map((pr) => ({ lift: pr.name, value: pr.weight, delta: pr.weight - pr.previous })),
      title: session?.bonus ? 'Bonus mobility complete' : undefined,
      planTitle: plan.title,
      redo: (summary?.tests ?? []).filter((t) => t.status === 'failed').map((t) => ({ lift: t.name, value: t.weight, best: t.best })),
    });
  };

  /** After an exercise is done or skipped: open the next unfinished one, or the next section. */
  const advance = (section: PlannedSection, doneKey: string) => {
    const left = section.items.filter((i) => i.key !== doneKey && !isFinished(session, i.key));
    setCurrent(left[0]?.key ?? null);
    if (!left.length) setOpen(null);
  };

  return (
    <AppScreen
      title={session?.bonus ? 'Bonus Mobility' : plan.title}
      onBack={navigation.goBack}
      right={session && !completed ? <ElapsedTimer startedAt={session.startedAt} breakMs={session.breakMs} /> : null}
      bodyStyle={{ gap: 8 }}
      hideFooterWhileTyping
      footer={
        <View>
          {rest ? (
            <RestTimer
              key={rest.endsAt - rest.total * 1000}
              endsAt={rest.endsAt}
              total={rest.total}
              onDone={endRest}
              onAdjust={(seconds) => setRest((r) => (r ? { endsAt: Math.max(Date.now(), r.endsAt + seconds * 1000), total: Math.max(1, r.total + seconds) } : r))}
            />
          ) : null}
          {resumable ? (
            <View style={{ gap: 10 }}>
              <PrimaryButton label="Resume workout" onPress={resume} />
              <OutlineButton label="Done" onPress={finish} />
            </View>
          ) : (
            <PrimaryButton
              label={finishing ? 'Saving…' : editing ? 'Done editing' : completed ? 'Done' : session ? 'Finish workout' : 'Start workout'}
              loading={finishing}
              disabled={finishing}
              onPress={finish}
            />
          )}
        </View>
      }
    >
      {continuing ? (
        <View style={[s.notice, { borderColor: colors.goldBorder }]}>
          <Text style={s.noticeText}>Continuing today’s workout. Pick up where you left off, then tap Finish workout.</Text>
        </View>
      ) : editing ? (
        <View style={[s.notice, { borderColor: colors.goldBorder }]}>
          <Text style={s.noticeText}>Editing a finished workout. Changes save as you make them; PRs and stats update.</Text>
        </View>
      ) : completed ? (
        <View style={s.notice}>
          <CheckGreenSm width={14} height={14} />
          <Text style={s.noticeText}>Completed{notToday ? ` on ${dayLabel(date)}` : ''} · view only</Text>
          {session && canEdit(session) ? (
            <LinkText
              onPress={() => {
                haptic.tap();
                animateLayout();
                setEditing(true);
              }}
            >
              Edit
            </LinkText>
          ) : null}
        </View>
      ) : notToday ? (
        <View style={s.notice}>
          <Text style={s.noticeText}>{dayLabel(date)}’s workout. Finish it here, or go back to discard it from Home.</Text>
        </View>
      ) : null}

      {day?.offline || !training.online || slowSync ? (
        <View style={s.offline}>
          <Text style={s.offlineText}>
            {training.online ? `Saving ${training.pending} change(s)…` : 'Offline — your sets are saved on this phone and will sync.'}
          </Text>
        </View>
      ) : null}

      {finished ? null : (
      <Segmented<Environment>
        height={32}
        fontSize={13}
        options={[
          { value: 'full', label: 'Full Gym' },
          { value: 'home', label: 'Home Gym' },
          { value: 'bodyweight', label: 'Bodyweight' },
        ]}
        value={session?.environment ?? plan.environment}
        onChange={setEnvironment}
      />
      )}

      {phase ? (
        <View style={s.phaseCard}>
          <Text style={s.phaseTitle}>
            {phase.label}
            <Text style={s.phaseWeek}>
              {' '}
              · Week {phase.week} of {phase.weeks}
            </Text>
          </Text>
          <Text style={s.phaseNote}>
            {phase.leadIn
              ? `Your program starts ${startLabel(phase.startsOn)}. Train with these workouts until then.`
              : `Week ${phase.cycleWeek} of your ${phase.cycleWeeks}-week cycle. Your phase moves forward as you train.`}
          </Text>
        </View>
      ) : null}

      {throwsBall && !session?.bonus ? (
        <View style={s.armRow}>
          <View style={s.armLeft}>
            <ArmCareSm width={16} height={16} />
            <Text style={s.armText}>Pre-activity arm care</Text>
          </View>
          <LinkText onPress={() => navigation.navigate('ArmCare')}>Open</LinkText>
        </View>
      ) : null}

      {plan.sections.map((section) => {
        const finished = section.items.filter((i) => isFinished(session, i.key)).length;
        const complete = finished === section.items.length;
        const expanded = openKey === section.key;
        const locked = isLocked(section);
        return (
          <Card key={section.key} style={[s.section, expanded && !locked && { borderColor: 'rgba(212,160,23,0.4)' }]}>
            <Pressable
              style={({ pressed }) => [s.sectionHead, pressed && { opacity: 0.7 }]}
              onPress={() => {
                haptic.select();
                animateLayout();
                setOpen(expanded ? '' : section.key);
                setCurrent(null);
              }}
              accessibilityState={{ expanded }}
            >
              <Text style={s.sectionTitle}>
                {section.title} <Text style={s.sectionCount}>· {section.items.length}</Text>
                {section.minutes ? <Text style={s.sectionCount}> · ~{section.minutes} min</Text> : null}
              </Text>
              <View style={s.progress}>
                {locked ? <LockSm width={13} height={13} /> : null}
                <Text style={[s.progressText, complete && { color: colors.success }]}>
                  {finished}/{section.items.length}
                </Text>
                {complete ? <CheckGreenSm width={14} height={14} /> : null}
                {expanded ? <ChevronDownSm width={16} height={16} /> : <ChevronRight width={16} height={16} />}
              </View>
            </Pressable>

            {expanded && locked ? (
              <Text style={s.lockedText}>Complete your warm-up to unlock today’s lifts.</Text>
            ) : expanded ? (
              section.items.map((item, i) => (
                <ItemCard
                  key={item.key}
                  item={item}
                  state={session?.items[item.key]}
                  section={section.key}
                  readOnly={completed}
                  expanded={item.key === currentKey}
                  first={i === 0}
                  lastWeight={day?.lastWeights[session?.items[item.key]?.swappedTo?.exerciseId ?? item.exerciseId]}
                  draft={training.draftFor(date, item.key)}
                  onDraft={(draft) => training.saveDraft(date, item.key, draft)}
                  onExpand={() => {
                    animateLayout();
                    setCurrent(item.key);
                  }}
                  onToggleDone={(done) => {
                    if (done) haptic.success();
                    else haptic.medium();
                    animateLayout();
                    training.dispatch(date, { type: 'item.status', itemKey: item.key, status: done ? 'done' : 'pending' });
                    if (done) advance(section, item.key);
                  }}
                  onLogAll={(entries) => {
                    // The whole exercise ticked: its remaining sets are logged with the weights shown, so they count and are remembered.
                    Keyboard.dismiss();
                    haptic.success();
                    animateLayout();
                    for (const set of entries) training.dispatch(date, { type: 'set.log', itemKey: item.key, ...set });
                    training.dispatch(date, { type: 'item.status', itemKey: item.key, status: 'done' });
                    // ★ lifts wait for the RPE answer before moving on.
                    if (item.threeRm) setCurrent(item.key);
                    else advance(section, item.key);
                  }}
                  onSkip={(reason) => {
                    haptic.tap();
                    animateLayout();
                    training.dispatch(date, { type: 'item.skip', itemKey: item.key, reason });
                    advance(section, item.key);
                  }}
                  onLog={(entries) => {
                    Keyboard.dismiss();
                    animateLayout();
                    for (const set of entries) training.dispatch(date, { type: 'set.log', itemKey: item.key, ...set });
                    if (entries.some((set) => set.rpe != null)) {
                      haptic.select(); // an RPE answer, not a new set
                      // The last set's answer was all that kept a finished ★ lift open.
                      if (session?.items[item.key]?.status === 'done') advance(section, item.key);
                      return;
                    }
                    const keyOf = (x: { index: number; side: string | null }) => `${x.index}:${x.side ?? ''}`;
                    const logged = new Set([...(session?.items[item.key]?.sets ?? []).map(keyOf), ...entries.map(keyOf)]);
                    const perSet = entries.length;
                    // Every set logged: tick the exercise and move on; otherwise rest before the next one.
                    if (logged.size >= item.prescription.sets * perSet) {
                      haptic.success();
                      training.dispatch(date, { type: 'item.status', itemKey: item.key, status: 'done' });
                      // ★ lifts wait for the RPE answer before moving on.
                      if (!item.threeRm) advance(section, item.key);
                    } else {
                      haptic.tap();
                      if (item.restSeconds) setRest({ endsAt: Date.now() + item.restSeconds * 1000, total: item.restSeconds });
                    }
                  }}
                  onDeleteSet={(index, side) => {
                    haptic.medium();
                    animateLayout();
                    training.dispatch(date, { type: 'set.delete', itemKey: item.key, index, side });
                  }}
                  onSwap={
                    (item.family ?? item.pattern) && section.key === 'lift' && !completed
                      ? () => navigation.navigate('SwapExercise', { date, itemKey: item.key, exerciseId: item.exerciseId })
                      : undefined
                  }
                  onVideo={() =>
                    navigation.navigate('FormVideo', {
                      exerciseId: session?.items[item.key]?.swappedTo?.exerciseId ?? item.exerciseId,
                      name: session?.items[item.key]?.swappedTo?.name ?? item.name,
                      cues: item.cues,
                    })
                  }
                />
              ))
            ) : null}
          </Card>
        );
      })}
      <FormError message={loadError} />
    </AppScreen>
  );
}

/** "Monday" for a YYYY-MM-DD date. */
function dayLabel(date: string) {
  return new Date(`${date}T12:00:00Z`).toLocaleDateString('en-US', { weekday: 'long', timeZone: 'UTC' });
}

function isFinished(session: Session | null, key: string) {
  const status = session?.items[key]?.status;
  return status === 'done' || status === 'skipped';
}

/** Saturday and Sunday (v3): rest, with a bonus mobility session on offer. */
function RestDay({
  error,
  offline,
  bonusAvailable,
  onBack,
  onBonus,
}: {
  error: string | null;
  offline: boolean;
  bonusAvailable: boolean;
  onBack: () => void;
  onBonus: () => void;
}) {
  return (
    <AppScreen title="Rest Day" onBack={onBack} bodyStyle={{ gap: 12 }} footer={bonusAvailable ? <PrimaryButton label="Start bonus mobility (30 min)" onPress={onBonus} /> : undefined}>
      <Card style={{ padding: 18, gap: 8 }}>
        <Text style={s.restTitle}>No workout today</Text>
        <Text style={s.restBody}>Recovery is part of training: sleep 8+ hours, hydrate, and keep any sport practice light.</Text>
        <Text style={s.restBody}>Want to move? The bonus mobility session counts toward your streak without replacing scheduled training.</Text>
      </Card>
      {offline ? <Text style={s.restBody}>You’re offline. Connect to load today’s workout.</Text> : null}
      <FormError message={error} />
    </AppScreen>
  );
}

/** Time trained so far; the break before continuing a finished workout isn't counted. */
function ElapsedTimer({ startedAt, breakMs = 0 }: { startedAt: string; breakMs?: number }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  const secs = Math.max(0, Math.floor((now - Date.parse(startedAt) - breakMs) / 1000));
  const label = secs >= 3600 ? `${Math.floor(secs / 3600)}:${String(Math.floor((secs % 3600) / 60)).padStart(2, '0')}h` : `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`;
  return (
    <View style={s.timer}>
      <Timer width={16} height={16} />
      <Text style={s.timerText}>{label}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  notice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: radii.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.divider,
  },
  noticeText: { flex: 1, fontFamily: fonts.regular, fontSize: 13, color: colors.textSoft },
  offline: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: radii.md, backgroundColor: 'rgba(240,140,46,0.1)', borderWidth: 1, borderColor: 'rgba(240,140,46,0.35)' },
  offlineText: { fontFamily: fonts.regular, fontSize: 13, color: colors.textWarm },
  phaseCard: {
    paddingHorizontal: 14,
    paddingVertical: 12,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.divider,
    borderRadius: radii.card,
  },
  phaseTitle: { fontFamily: fonts.extrabold, fontSize: 14, color: colors.text },
  phaseWeek: { fontFamily: fonts.semibold, color: colors.textDim },
  phaseNote: { fontFamily: fonts.regular, fontSize: 12, color: colors.textCaption, paddingTop: 4 },
  timer: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  timerText: { fontFamily: fonts.extrabold, fontSize: 15, color: colors.gold, fontVariant: ['tabular-nums'] },
  armRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  armLeft: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  armText: { fontFamily: fonts.regular, fontSize: 14, color: colors.textSoft },
  section: { paddingHorizontal: 16, paddingVertical: 12 },
  sectionHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  sectionTitle: { flex: 1, fontFamily: fonts.extrabold, fontSize: 16, color: colors.text },
  sectionCount: { fontFamily: fonts.semibold, color: colors.textDim },
  progress: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  progressText: { fontFamily: fonts.regular, fontSize: 13, color: colors.textCaption },
  lockedText: { fontFamily: fonts.regular, fontSize: 13, color: colors.textMuted, paddingTop: 12 },
  restTitle: { fontFamily: fonts.extrabold, fontSize: 18, color: colors.text },
  restBody: { fontFamily: fonts.regular, fontSize: 14, lineHeight: 20, color: colors.textMuted },
});
