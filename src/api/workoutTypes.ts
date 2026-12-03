/** Workout shapes the API answers with (backend/src/workouts/generator.ts, session.types.ts). */

export type Environment = 'full' | 'home' | 'bodyweight';
export type ExerciseKind = 'weighted' | 'reps' | 'timed' | 'distance' | 'drill';
export type SectionKey = 'warmup' | 'lift' | 'speed' | 'cooldown' | 'mobility' | 'core';
export type DoseUnit = 'reps' | 'sec' | 'min' | 'yd' | 'through' | 'breaths';
export type SkipReason = 'no_equipment' | 'injury_pain' | 'out_of_time' | 'other';
export type RpeRating = 'easy' | 'right' | 'hard';

export interface Prescription {
  text: string;
  sets: number;
  target: { min: number; max: number } | null;
  unit: DoseUnit;
  perSide: boolean;
}

export interface PlannedItem {
  key: string;
  exerciseId: string;
  templateExerciseId: string;
  name: string;
  kind: ExerciseKind;
  threeRm: boolean;
  pattern: string | null;
  prescription: Prescription;
  rest: string | null;
  restSeconds: number | null;
  tempo: string | null;
  notes: string | null;
  femaleAddition: boolean;
  hasVideo: boolean;
  cues: string[];
  /** Target muscle (backend src/library/muscles.ts); null for drills, stretches and core work. */
  muscle?: string | null;
  /** Swap family: the swap button shows when there is one. */
  family?: string | null;
  /** A weight to start from: 3RM × this week's intensity, or the best to match. */
  suggestedWeight?: number | null;
  /** The engine's first guess for a weighted exercise never logged; the athlete's own weight replaces it once logged. */
  startingWeight?: number | null;
}

export interface PlannedSection {
  key: SectionKey;
  title: string;
  minutes: number | null;
  items: PlannedItem[];
}

export interface WorkoutPlan {
  day: 'monday' | 'tuesday' | 'wednesday' | 'thursday' | 'friday';
  title: string;
  subtitle: string;
  minutes: number;
  sport: string;
  goal: string;
  environment: Environment;
  sections: PlannedSection[];
  /** A rest day's session of make-up work only. */
  makeup?: boolean;
}

export interface SetLog {
  index: number;
  side: 'left' | 'right' | null;
  weight: number | null;
  reps: number | null;
  seconds: number | null;
  distance: number | null;
  rpe: RpeRating | null;
  loggedAt: string;
}

export interface ItemState {
  status: 'pending' | 'done' | 'skipped';
  skipReason: SkipReason | null;
  /** `startingWeight`: what to fill in if the swapped-in exercise has no logged weight. */
  swappedTo: { exerciseId: string; name: string; kind: ExerciseKind; startingWeight?: number | null } | null;
  sets: SetLog[];
}

export interface SessionSummary {
  minutes: number;
  sets: number;
  volume: number;
  counted: boolean;
  completion: number;
  prs: { exerciseId: string; name: string; weight: number; previous: number }[];
  /** ★ lifts judged in this workout. Only a redo ('failed') is shown to the athlete. */
  tests?: { exerciseId: string; name: string; status: 'pending' | 'passed' | 'failed' | 'accepted'; weight: number | null; best: number | null }[];
}

export interface Session {
  id: string;
  date: string;
  bonus: boolean;
  status: 'in_progress' | 'completed';
  environment: Environment;
  plan: WorkoutPlan;
  items: Record<string, ItemState>;
  startedAt: string;
  /** The latest set, tick, skip or swap (absent on sessions saved before it existed). */
  lastActivityAt?: string | null;
  completedAt: string | null;
  /** Time between finishing and continuing it: not counted as training. */
  breakMs?: number;
  /** Set while a finished workout is being continued; cleared when it's finished again. */
  resumedAt?: string | null;
  summary: SessionSummary | null;
}

/** Yesterday's workout, left unfinished: the Dashboard offers to resume, save or discard it. */
export interface UnfinishedSession {
  date: string;
  title: string;
  bonus: boolean;
  finished: number;
  total: number;
  sets: number;
}

/** An older unfinished workout the server saved for the athlete (it had logged work). */
export interface ClosedSession {
  date: string;
  title: string;
  sets: number;
  counted: boolean;
}

export type LastWeights = Record<string, { weight: number; reps: number | null; date: string | null; best?: number | null }>;

/** Where the athlete is in the training cycle (the phase card). */
export interface ProgramSummary {
  block: 'foundation' | 'strength' | 'power' | 'deload';
  label: string;
  week: number;
  weeks: number;
  cycle: number;
  cycleWeek: number;
  cycleWeeks: number;
  /** Joined mid-week: week 1 starts on `startsOn`. */
  leadIn: boolean;
  startsOn: string;
}

/** Yesterday's lift day, missed or unfinished: its exercises can be added to today. Shown once. */
export interface MissedDay {
  date: string;
  title: string;
  started: boolean;
  items: PlannedItem[];
}

export interface WorkoutDay {
  date: string;
  restDay: boolean;
  plan: WorkoutPlan | null;
  session: Session | null;
  lastWeights: LastWeights;
  program?: ProgramSummary;
  /** Only when the date asked for is today. */
  unfinished?: UnfinishedSession | null;
  autoClosed?: ClosedSession[];
  missed?: MissedDay | null;
}

export interface ExerciseStats {
  exerciseId: string;
  environment: Environment;
  lastWeight: number | null;
  lastReps: number | null;
  lastDate: string | null;
  bestWeight: number | null;
  bestDate: string | null;
}

/** The next 7 days in every environment, for offline training. */
export interface UpcomingPack {
  generatedAt: string;
  today: string;
  days: { date: string; plans: Record<Environment, WorkoutPlan | null> }[];
  bonus: Record<Environment, WorkoutPlan>;
  stats: ExerciseStats[];
  program?: ProgramSummary;
}

export interface SwapOption {
  exerciseId: string;
  name: string;
  equipment: string;
  difficulty: string;
  notes: string | null;
  kind: ExerciseKind;
  hasVideo: boolean;
  lastWeight: number | null;
  startingWeight?: number | null;
}

export interface FormVideo {
  available: boolean;
  url: string | null;
  posterUrl: string | null;
  angle: string | null;
  expiresAt: string | null;
  cues: string[];
  reason?: 'none' | 'unavailable';
}

export interface ArmCareItem {
  id: string;
  phase: 'pre' | 'post' | 'rest';
  name: string;
  dose: string;
  sports: string[];
  notes: string | null;
}

type Base = { id: string; at: string; date: string };
/** The writes the workout screen makes (backend/src/workouts/workouts.schemas.ts). */
export type Mutation = Base &
  (
    /** `plan`: the workout the phone showed, so the server starts from the same one (offline pack). */
    | { type: 'session.start'; environment: Environment; bonus?: boolean; plan?: WorkoutPlan }
    | { type: 'session.environment'; environment: Environment }
    | {
        type: 'set.log';
        itemKey: string;
        index: number;
        side?: 'left' | 'right' | null;
        weight?: number | null;
        reps?: number | null;
        seconds?: number | null;
        distance?: number | null;
        rpe?: RpeRating | null;
      }
    | { type: 'set.delete'; itemKey: string; index: number; side?: 'left' | 'right' | null }
    | { type: 'item.status'; itemKey: string; status: 'pending' | 'done' }
    | { type: 'item.skip'; itemKey: string; reason: SkipReason }
    | { type: 'item.swap'; itemKey: string; exerciseId: string | null }
    | { type: 'session.complete' }
    /** Continue a finished workout (same day, work left). */
    | { type: 'session.resume' }
    /** "Add to Today": exercises from the missed lift day `from`. */
    | { type: 'items.add'; from: string; items: PlannedItem[] }
    | { type: 'session.discard' }
  );

/** A mutation without the fields the queue fills in. */
export type MutationInput = Mutation extends infer M ? (M extends Mutation ? Omit<M, 'id' | 'at' | 'date'> : never) : never;

export interface SyncResponse {
  results: { id: string; status: 'applied' | 'duplicate' | 'rejected'; error?: string }[];
  /** `null`: the date's session was discarded. */
  sessions: Record<string, Session | null>;
}
