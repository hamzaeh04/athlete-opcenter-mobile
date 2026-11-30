import { createContext, ReactNode, useContext, useMemo, useState } from 'react';

export type Equipment = 'full' | 'home' | 'bodyweight';
export type Phase = 'foundation' | 'strength' | 'power' | 'deload';

export type Exercise = {
  id: string;
  name: string;
  prescription: string; // "3×10" or "3 sets × 8–12 reps"
  sets: number;
  /** Strength lifts record a weight per set; the rest are tick-only. */
  weighted?: boolean;
  recommended?: number;
  category?: string;
  hasVideo?: boolean;
  cues?: string[];
};

export type Section = { id: string; name: string; exercises: Exercise[] };

export type PR = { lift: string; value: number; trend: 'up' | 'flat'; date: string; prev?: number };

// Sample program until the program-builder API is connected.
export const TODAY = {
  title: 'Lower Body Strength',
  phaseLabel: 'Foundation',
  estMinutes: 45,
  sections: [
    {
      id: 'warmup',
      name: 'Dynamic Warmup',
      exercises: [
        { id: 'w1', name: 'Jumping Jacks', prescription: '1×30s', sets: 1 },
        { id: 'w2', name: 'Leg Swings', prescription: '2×10', sets: 2 },
        { id: 'w3', name: 'Walking Lunges', prescription: '2×8', sets: 2 },
        { id: 'w4', name: 'Hip Circles', prescription: '2×10', sets: 2 },
        { id: 'w5', name: 'A-Skips', prescription: '2×20yd', sets: 2 },
      ],
    },
    {
      id: 'strength',
      name: 'Strength',
      exercises: [
        {
          id: 's1',
          name: 'Trap Bar Deadlift',
          prescription: '3 sets × 8–12 reps',
          sets: 3,
          weighted: true,
          recommended: 135,
          category: 'Hinge',
          hasVideo: true,
          cues: [
            'Hips back, chest proud — bar stays close to the shins.',
            'Brace hard and push the floor away through mid-foot.',
            "Lock out tall with glutes; don't lean back.",
          ],
        },
        { id: 's2', name: 'Goblet Squat', prescription: '3×10', sets: 3, weighted: true, recommended: 45, category: 'Squat' },
        { id: 's3', name: 'Bulgarian Split Squat', prescription: '3×8', sets: 3, weighted: true, recommended: 25, category: 'Lunge' },
        { id: 's4', name: 'Hip Thrust', prescription: '3×10', sets: 3, weighted: true, recommended: 95, category: 'Hinge' },
      ],
    },
    {
      id: 'speed',
      name: 'Speed & Agility',
      exercises: [
        { id: 'a1', name: 'Lateral Bounds', prescription: '3×6', sets: 3 },
        { id: 'a2', name: '10-yd Sprints', prescription: '4×1', sets: 4 },
        { id: 'a3', name: 'Ladder Drills', prescription: '3×1', sets: 3 },
      ],
    },
    {
      id: 'cooldown',
      name: 'Cooldown',
      exercises: [
        { id: 'c1', name: 'Hamstring Stretch', prescription: '2×30s', sets: 2 },
        { id: 'c2', name: 'Hip Flexor Stretch', prescription: '2×30s', sets: 2 },
        { id: 'c3', name: 'Foam Roll Quads', prescription: '1×60s', sets: 1 },
        { id: 'c4', name: "Child's Pose", prescription: '1×60s', sets: 1 },
      ],
    },
  ] as Section[],
};

export const SWAP_OPTIONS: Record<string, { name: string; note: string }[]> = {
  Hinge: [
    { name: 'Romanian Deadlift', note: 'Full Gym · last: 115 lb' },
    { name: 'Kettlebell Deadlift', note: 'Full Gym · no history' },
    { name: 'Single-Leg RDL', note: 'Full Gym · last: 95 lb' },
    { name: 'Good Morning', note: 'Full Gym · no history' },
    { name: 'Cable Pull-Through', note: 'Full Gym · last: 40 lb' },
  ],
  Squat: [
    { name: 'Front Squat', note: 'Full Gym · no history' },
    { name: 'Box Squat', note: 'Full Gym · last: 135 lb' },
    { name: 'Leg Press', note: 'Full Gym · no history' },
  ],
  Lunge: [
    { name: 'Reverse Lunge', note: 'Full Gym · no history' },
    { name: 'Step-Up', note: 'Full Gym · last: 30 lb' },
  ],
};

export const THREE_RM_LIFTS = ['Back Squat', 'Bench Press', 'Trap Bar Deadlift'] as const;

/** Phases run in order; each lasts PHASE_DAYS workout days and unlocks the next when finished. */
export const PHASES: { id: Phase; label: string }[] = [
  { id: 'foundation', label: 'Foundation' },
  { id: 'strength', label: 'Strength' },
  { id: 'power', label: 'Power' },
  { id: 'deload', label: 'Deload' },
];
export const PHASE_DAYS = 60;

/** Highest phase index the athlete has unlocked for a given number of completed workout days. */
export function unlockedPhaseIndex(daysCompleted: number) {
  return Math.min(PHASES.length - 1, Math.floor(daysCompleted / PHASE_DAYS));
}

/** Completed days within a phase (0–60): full for finished phases, partial for the current one, 0 if locked. */
export function phaseDaysDone(phase: Phase, daysCompleted: number) {
  const index = PHASES.findIndex((p) => p.id === phase);
  return Math.max(0, Math.min(PHASE_DAYS, daysCompleted - index * PHASE_DAYS));
}

export const phaseLabel = (phase: Phase) => PHASES.find((p) => p.id === phase)?.label ?? '';

type State = {
  equipment: Equipment;
  phase: Phase;
  /** Total workout days finished across the program; drives phase unlocks. */
  daysCompleted: number;
  /** Date key of the last day counted, so finishing twice in one day counts once. */
  lastCompletedOn: string | null;
  startedAt: number | null;
  /** Exercise ids the athlete has ticked off. Warmup starts complete to mirror the design. */
  done: Record<string, boolean>;
  /** Weight entered per set: weights[exerciseId][setIndex]. */
  weights: Record<string, string[]>;
  /** Session-only swaps: original exercise id → replacement name. */
  swaps: Record<string, string>;
  prs: PR[];
};

const initial: State = {
  equipment: 'full',
  phase: 'foundation',
  // Sample progress until workout history comes from the backend: 11 of 60 Foundation days done.
  daysCompleted: 11,
  lastCompletedOn: null,
  startedAt: null,
  done: { w1: true, w2: true, w3: true, w4: true, w5: true, s2: true },
  weights: {},
  swaps: {},
  prs: [
    { lift: 'Back Squat', value: 185, trend: 'up', date: 'Oct 2', prev: 175 },
    { lift: 'Bench Press', value: 135, trend: 'up', date: 'Oct 2' },
    { lift: 'Trap Bar Deadlift', value: 225, trend: 'flat', date: 'Aug 4' },
  ],
};

type Ctx = {
  state: State;
  setEquipment: (e: Equipment) => void;
  setPhase: (p: Phase) => void;
  start: () => void;
  toggleDone: (id: string) => void;
  setWeight: (id: string, set: number, value: string) => void;
  swap: (id: string, name: string) => void;
  /** Saves new 3RM values and returns lifts that beat the old record. */
  recordMaxes: (values: Partial<Record<string, number>>) => { lift: string; value: number; delta: number }[];
  /** Ends the session: returns summary stats and any PRs set from logged weights. */
  finish: () => WorkoutSummary;
  reset: () => void;
};

export type WorkoutSummary = {
  minutes: number;
  sets: number;
  volume: number;
  prs: { lift: string; value: number; delta: number }[];
  /** Set when this session completed day 60 of a phase and opened the next one. */
  unlocked?: string;
};

const WorkoutContext = createContext<Ctx | null>(null);

const REPS_FOR_VOLUME = 10;

export function WorkoutProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState(initial);

  const value = useMemo<Ctx>(() => {
    const exercises = TODAY.sections.flatMap((s) => s.exercises);

    const applyPrs = (prs: PR[], values: Partial<Record<string, number>>) => {
      const beaten: { lift: string; value: number; delta: number }[] = [];
      const next = prs.map((pr) => {
        const v = values[pr.lift];
        if (v != null && v > pr.value) {
          beaten.push({ lift: pr.lift, value: v, delta: v - pr.value });
          return { ...pr, prev: pr.value, value: v, trend: 'up' as const, date: formatShort(new Date()) };
        }
        return pr;
      });
      return { next, beaten };
    };

    return {
      state,
      setEquipment: (equipment) => setState((s) => ({ ...s, equipment })),
      setPhase: (phase) =>
        setState((s) => (PHASES.findIndex((p) => p.id === phase) <= unlockedPhaseIndex(s.daysCompleted) ? { ...s, phase } : s)),
      start: () => setState((s) => (s.startedAt ? s : { ...s, startedAt: Date.now() })),
      toggleDone: (id) => setState((s) => ({ ...s, done: { ...s.done, [id]: !s.done[id] } })),
      setWeight: (id, set, v) =>
        setState((s) => {
          const row = [...(s.weights[id] ?? [])];
          row[set] = v.replace(/[^\d.]/g, '');
          return { ...s, weights: { ...s.weights, [id]: row } };
        }),
      swap: (id, name) => setState((s) => ({ ...s, swaps: { ...s.swaps, [id]: name } })),
      recordMaxes: (values) => {
        const { next, beaten } = applyPrs(state.prs, values);
        setState((s) => ({ ...s, prs: next }));
        return beaten;
      },
      finish: () => {
        let sets = 0;
        let volume = 0;
        const heaviest: Record<string, number> = {};
        for (const ex of exercises) {
          if (!state.done[ex.id] && !state.weights[ex.id]?.some(Boolean)) continue;
          if (!ex.weighted) {
            sets += ex.sets;
            continue;
          }
          const logged = (state.weights[ex.id] ?? []).map(Number).filter((n) => n > 0);
          sets += logged.length || ex.sets;
          volume += logged.reduce((sum, w) => sum + w * REPS_FOR_VOLUME, 0);
          const name = state.swaps[ex.id] ?? ex.name;
          if (logged.length) heaviest[name] = Math.max(...logged);
        }
        const { next, beaten } = applyPrs(state.prs, heaviest);
        const minutes = state.startedAt ? Math.max(1, Math.round((Date.now() - state.startedAt) / 60000)) : 0;

        // One workout day per calendar day counts toward the 60-day phase.
        const today = new Date().toDateString();
        const counts = state.lastCompletedOn !== today;
        const daysCompleted = state.daysCompleted + (counts ? 1 : 0);
        const before = unlockedPhaseIndex(state.daysCompleted);
        const after = unlockedPhaseIndex(daysCompleted);
        const unlocked = after > before ? PHASES[after] : undefined;

        setState((s) => ({
          ...s,
          prs: next,
          daysCompleted,
          lastCompletedOn: counts ? today : s.lastCompletedOn,
          phase: unlocked ? unlocked.id : s.phase,
        }));
        return { minutes, sets, volume, prs: beaten, unlocked: unlocked?.label };
      },
      reset: () =>
        setState((s) => ({ ...initial, prs: s.prs, phase: s.phase, daysCompleted: s.daysCompleted, lastCompletedOn: s.lastCompletedOn })),
    };
  }, [state]);

  return <WorkoutContext.Provider value={value}>{children}</WorkoutContext.Provider>;
}

export function useWorkout() {
  const ctx = useContext(WorkoutContext);
  if (!ctx) throw new Error('useWorkout must be used inside WorkoutProvider');
  return ctx;
}

export function findExercise(id: string) {
  for (const s of TODAY.sections) {
    const ex = s.exercises.find((e) => e.id === id);
    if (ex) return ex;
  }
  return undefined;
}

export function formatShort(d: Date) {
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export const TOTAL_EXERCISES = TODAY.sections.reduce((n, s) => n + s.exercises.length, 0);
