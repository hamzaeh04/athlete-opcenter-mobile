import type { PlannedItem, Session, SessionSummary } from '../api/workoutTypes';

/** Mirrors backend/src/workouts/completion.ts, so Workout Complete works offline. The server's answer replaces it. */
const COMPOUND = [
  'quad_dominant_bilateral',
  'quad_dominant_unilateral',
  'hip_hinge_bilateral',
  'hip_hinge_unilateral',
  'horizontal_press',
  'vertical_press',
  'horizontal_pull',
  'vertical_pull',
  'glute_hip',
];

/** Mirrors trainingMinutes in completion.ts: a workout finished the next day ends 10 min after its last activity; 4 h at most. */
export function trainingMinutes(session: Pick<Session, 'startedAt' | 'lastActivityAt' | 'breakMs'>, end: Date): number {
  const last = session.lastActivityAt ? Date.parse(session.lastActivityAt) + 10 * 60_000 : end.getTime();
  const ms = Math.min(end.getTime(), last) - Date.parse(session.startedAt) - (session.breakMs ?? 0);
  return Math.min(240, Math.max(1, Math.round(ms / 60_000)));
}

/** Mirrors breakBefore in completion.ts: the time from when training last stopped to continuing at `at`. */
export function breakBefore(session: Pick<Session, 'lastActivityAt' | 'completedAt' | 'resumedAt'>, at: string): number {
  const last = session.lastActivityAt ? Date.parse(session.lastActivityAt) + 10 * 60_000 : null;
  const now = Date.parse(at);
  let stopped: number;
  if (session.resumedAt) {
    const resumed = Date.parse(session.resumedAt);
    stopped = last != null && last > resumed ? last : resumed;
  } else {
    const finished = session.completedAt ? Date.parse(session.completedAt) : now;
    stopped = last != null ? Math.min(finished, last) : finished;
  }
  return Math.max(0, now - stopped);
}

/**
 * Today's finished workout with exercises still left (not done or skipped): Home
 * offers "Review / Continue" and the workout a "Resume workout" button. A fully
 * finished workout is only "Review". Only on the day itself; later days keep the
 * 7-day "Edit" for corrections.
 */
export function canContinue(session: Session | null | undefined, today: string, now = new Date()): boolean {
  if (!session || session.status !== 'completed' || session.date !== today) return false;
  // Within the server's correction window (always true the same day, but the server checks it).
  if (!session.completedAt || now.getTime() - Date.parse(session.completedAt) > 7 * 86_400_000) return false;
  const { finished, total } = progressOf(session);
  return finished < total;
}

/** Whether anything was logged, ticked, skipped or swapped (an untouched session is only a workout someone opened). */
export const hasWork = (session: Pick<Session, 'items'> | null | undefined) =>
  !!session && Object.values(session.items).some((s) => s.status !== 'pending' || s.sets.length > 0 || s.swappedTo !== null);

/** Exercises done or skipped, of the plan's. */
export function progressOf(session: Session) {
  const items = session.plan.sections.flatMap((s) => s.items);
  const finished = items.filter((i) => ['done', 'skipped'].includes(session.items[i.key]?.status ?? 'pending')).length;
  return { finished, total: items.length };
}

const isCompound = (item: PlannedItem) => item.threeRm || (item.pattern != null && COMPOUND.includes(item.pattern));

export function summarize(session: Session, bestBefore: Map<string, number>, now: Date): SessionSummary {
  const items = session.plan.sections.flatMap((section) => section.items.map((item) => ({ section: section.key, item })));
  const state = (key: string) => session.items[key];
  const worked = (key: string) => {
    const s = state(key);
    return !!s && (s.status === 'done' || (s.status !== 'skipped' && s.sets.length > 0));
  };
  let sets = 0;
  let volume = 0;
  let done = 0;
  const heaviest = new Map<string, { weight: number; name: string }>();
  for (const { item } of items) {
    const s = state(item.key);
    if (worked(item.key)) done++;
    if (!s) continue;
    if (s.sets.length) sets += new Set(s.sets.map((set) => `${set.index}:${set.side ?? ''}`)).size;
    else if (s.status === 'done') sets += item.prescription.sets;
    const exerciseId = s.swappedTo?.exerciseId ?? item.exerciseId;
    const name = s.swappedTo?.name ?? item.name;
    for (const set of s.sets) {
      if (set.weight != null && set.reps != null) volume += set.weight * set.reps;
      if (set.weight != null && set.weight > (heaviest.get(exerciseId)?.weight ?? 0)) heaviest.set(exerciseId, { weight: set.weight, name });
    }
  }
  const all = (section: string) => items.filter((i) => i.section === section).every((i) => worked(i.item.key));
  const compounds = items.filter((i) => i.section === 'lift' && isCompound(i.item) && worked(i.item.key)).length;
  const hasLifts = items.some((i) => i.section === 'lift');
  return {
    minutes: trainingMinutes(session, now),
    sets,
    volume: Math.round(volume),
    counted: hasLifts ? all('warmup') && compounds >= 2 && all('cooldown') : done >= Math.ceil(items.length / 2),
    completion: items.length ? Math.round((done / items.length) * 100) / 100 : 0,
    prs: [...heaviest.entries()]
      .filter(([id, { weight }]) => bestBefore.has(id) && weight > bestBefore.get(id)!)
      .map(([exerciseId, { weight, name }]) => ({ exerciseId, name, weight, previous: bestBefore.get(exerciseId)! })),
  };
}
