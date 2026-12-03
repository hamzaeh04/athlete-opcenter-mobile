import type { Environment, ExerciseKind, ItemState, Mutation, PlannedItem, Session, WorkoutPlan } from '../api/workoutTypes';
import { breakBefore } from './summary';

/**
 * Applies a mutation to the local copy of a session, the way the server will
 * (backend/src/workouts/sessions.service.ts), so the screen updates at once,
 * online or not. The server's copy replaces it after each sync.
 */
export interface ReduceContext {
  /** The day's plan in another environment (from the offline pack), for an environment switch. */
  planFor?: (environment: Environment) => WorkoutPlan | null;
  /** Name and kind of a swap option, which the mutation itself doesn't carry. */
  swap?: { name: string; kind: ExerciseKind; startingWeight?: number | null };
}

const emptyItem = (): ItemState => ({ status: 'pending', skipReason: null, swappedTo: null, sets: [] });

/** Mutations that change what was trained (the session's last activity). */
const ACTIVITY = new Set<Mutation['type']>(['set.log', 'set.delete', 'item.status', 'item.skip', 'item.swap']);

export function startSession(date: string, plan: WorkoutPlan, environment: Environment, bonus: boolean, at: string): Session {
  return {
    id: `local:${date}`,
    date,
    bonus,
    status: 'in_progress',
    environment,
    plan,
    items: {},
    startedAt: at,
    lastActivityAt: null,
    completedAt: null,
    summary: null,
  };
}

/** Missed-day exercises added to a workout (backend src/workouts/makeup.ts). */
export const MAKEUP_TITLE = 'MAKE-UP WORK';
export const makeupKey = (exerciseId: string) => `lift:makeup:${exerciseId}`;

export function addItems(plan: WorkoutPlan, items: PlannedItem[]): WorkoutPlan {
  const have = new Set(plan.sections.flatMap((s) => s.items.map((i) => i.exerciseId)));
  const fresh = items
    .filter((i) => !have.has(i.exerciseId) && have.add(i.exerciseId))
    .map((i) => ({ ...i, key: makeupKey(i.exerciseId), threeRm: false }));
  if (!fresh.length) return plan;
  const sections = [...plan.sections];
  let index = sections.findIndex((s) => s.key === 'lift');
  if (index < 0) {
    const cooldown = sections.findIndex((s) => s.key === 'cooldown');
    index = cooldown < 0 ? sections.length : cooldown;
    sections.splice(index, 0, { key: 'lift', title: MAKEUP_TITLE, minutes: null, items: [] });
  }
  sections[index] = { ...sections[index], items: [...sections[index].items, ...fresh] };
  return { ...plan, sections };
}

/** A rest day's session of make-up work only. */
export function makeupPlan(base: Pick<WorkoutPlan, 'sport' | 'goal' | 'environment'>, missedDay: WorkoutPlan['day']): WorkoutPlan {
  return {
    day: missedDay,
    title: 'Make-up workout',
    subtitle: `From ${missedDay[0].toUpperCase()}${missedDay.slice(1)}'s workout`,
    minutes: 0,
    sport: base.sport,
    goal: base.goal,
    environment: base.environment,
    sections: [{ key: 'lift', title: MAKEUP_TITLE, minutes: null, items: [] }],
    makeup: true,
  };
}

/** A finished workout can be corrected for 7 days (backend EDIT_WINDOW_DAYS). */
export const EDIT_WINDOW_DAYS = 7;

export function canEdit(session: Pick<Session, 'status' | 'completedAt'>, now = new Date()): boolean {
  return session.status === 'completed' && !!session.completedAt && now.getTime() - Date.parse(session.completedAt) <= EDIT_WINDOW_DAYS * 86_400_000;
}

export function reduce(session: Session, mutation: Mutation, context: ReduceContext = {}): Session {
  // A finished workout is a record: only corrections to what was logged, within the window (the server agrees).
  if (
    session.status === 'completed' &&
    mutation.type !== 'session.complete' &&
    !((ACTIVITY.has(mutation.type) || mutation.type === 'session.resume') && canEdit(session))
  )
    return session;
  // Only a finished workout can be continued (the server rejects it otherwise).
  if (mutation.type === 'session.resume' && session.status !== 'completed') return session;
  if (mutation.type === 'session.discard') return session;
  const next: Session = { ...session, items: { ...session.items } };
  if (ACTIVITY.has(mutation.type) && (!session.lastActivityAt || mutation.at > session.lastActivityAt)) next.lastActivityAt = mutation.at;
  const item = (key: string) => {
    const copy = { ...(next.items[key] ?? emptyItem()) };
    copy.sets = [...copy.sets];
    next.items[key] = copy;
    return copy;
  };
  switch (mutation.type) {
    case 'session.start':
      return next;
    case 'session.environment': {
      if (mutation.environment === session.environment) return next;
      const replanned = context.planFor?.(mutation.environment);
      next.environment = mutation.environment;
      if (!replanned) return next;
      const touched = new Set(Object.entries(session.items).filter(([, s]) => s.status !== 'pending' || s.sets.length).map(([key]) => key));
      next.plan = {
        ...replanned,
        sections: replanned.sections.map((section) => {
          const old = session.plan.sections.find((s) => s.key === section.key);
          return { ...section, items: section.items.map((i) => (touched.has(i.key) ? (old?.items.find((o) => o.key === i.key) ?? i) : i)) };
        }),
      };
      return next;
    }
    case 'set.log': {
      const state = item(mutation.itemKey);
      const side = mutation.side ?? null;
      state.sets = [
        ...state.sets.filter((s) => !(s.index === mutation.index && s.side === side)),
        {
          index: mutation.index,
          side,
          weight: mutation.weight ?? null,
          reps: mutation.reps ?? null,
          seconds: mutation.seconds ?? null,
          distance: mutation.distance ?? null,
          rpe: mutation.rpe ?? null,
          loggedAt: mutation.at,
        },
      ].sort((a, b) => a.index - b.index);
      if (state.status === 'skipped') state.status = 'pending';
      return next;
    }
    case 'set.delete': {
      const state = item(mutation.itemKey);
      state.sets = state.sets.filter((s) => !(s.index === mutation.index && s.side === (mutation.side ?? null)));
      return next;
    }
    case 'item.status': {
      const state = item(mutation.itemKey);
      state.status = mutation.status;
      state.skipReason = null;
      return next;
    }
    case 'item.skip': {
      const state = item(mutation.itemKey);
      state.status = 'skipped';
      state.skipReason = mutation.reason;
      return next;
    }
    case 'item.swap': {
      const state = item(mutation.itemKey);
      state.swappedTo = mutation.exerciseId && context.swap ? { exerciseId: mutation.exerciseId, ...context.swap } : null;
      if (mutation.exerciseId) state.sets = [];
      return next;
    }
    case 'items.add':
      next.plan = addItems(session.plan, mutation.items);
      return next;
    case 'session.complete':
      next.status = 'completed';
      // Finished again after continuing: it now ends here.
      next.completedAt = !session.completedAt || session.resumedAt ? mutation.at : session.completedAt;
      next.resumedAt = null;
      return next;
    case 'session.resume':
      next.breakMs = (session.breakMs ?? 0) + breakBefore(session, mutation.at);
      next.resumedAt = mutation.at;
      return next;
  }
}
