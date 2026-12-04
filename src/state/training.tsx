import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { AppState } from 'react-native';

import { ApiError } from '../api/client';
import { api } from '../api/endpoints';
import type {
  Environment,
  ExerciseKind,
  LastWeights,
  MissedDay,
  Mutation,
  PlannedItem,
  MutationInput,
  ProgramSummary,
  Session,
  SessionSummary,
  ClosedSession,
  UnfinishedSession,
  UpcomingPack,
  WorkoutPlan,
} from '../api/workoutTypes';
import { makeupPlan, reduce, startSession, type ReduceContext } from '../sync/reducer';
import { singleFlight } from '../sync/singleFlight';
import { readJson, writeJson } from '../sync/storage';
import { hasWork, progressOf, summarize } from '../sync/summary';
import { useSession } from './session';

/** A day's workout as the screen shows it: from the API, or from the offline pack. */
export interface DayState {
  date: string;
  restDay: boolean;
  plan: WorkoutPlan | null;
  session: Session | null;
  lastWeights: LastWeights;
  offline: boolean;
  /** Today only: yesterday's workout left unfinished, to resume, save or discard. */
  unfinished?: UnfinishedSession | null;
  /** Today only: older unfinished workouts the server saved as they stood. */
  autoClosed?: ClosedSession[];
  /** Where the athlete is in the training cycle. */
  program?: ProgramSummary | null;
  /** Today only: yesterday's missed lift day, to add some of it to today (shown once). */
  missed?: MissedDay | null;
}

/** What was typed into an exercise's set rows but not logged yet. */
export interface InputDraft {
  /** By "setIndex:side". */
  weights: Record<string, string>;
  /** By set index. */
  reps: Record<string, string>;
}

export interface RestState {
  endsAt: number;
  total: number;
}

/** Per date: unlogged inputs by item key, and the running rest timer. Survives the app being killed. */
type Scratch = Record<string, { inputs: Record<string, InputDraft>; rest?: RestState | null }>;

interface Queued {
  mutation: Mutation;
  /** Local-only details the reducer needs again when rebasing (a swap's name). */
  swap?: { name: string; kind: ExerciseKind; startingWeight?: number | null };
}

type Ctx = {
  /** "Today" in the athlete's time zone. */
  today: string;
  days: Record<string, DayState>;
  /** Mutations waiting for a connection. */
  pending: number;
  online: boolean;
  /** The server refused a workout change (it was not saved): its reason, until dismissed. */
  syncError: string | null;
  clearSyncError(): void;
  load(date: string): Promise<DayState>;
  dispatch(date: string, input: MutationInput, extra?: { swap?: Queued['swap'] }): void;
  /** Completes the day's session and resolves with the server's summary (PRs) when it can reach it. */
  complete(date: string): Promise<SessionSummary | null>;
  /** Throws away the day's unfinished session. */
  discard(date: string): void;
  /** Hides the "we saved your unfinished workout" notice. */
  dismissAutoClosed(): void;
  /** Answers the missed-day prompt: adds the chosen exercises to today (none: cancelled). */
  answerMissed(missed: MissedDay, items: PlannedItem[]): void;
  draftFor(date: string, itemKey: string): InputDraft | undefined;
  saveDraft(date: string, itemKey: string, draft: InputDraft): void;
  /** The rest timer running on that date's workout, if it hasn't ended. */
  restFor(date: string): RestState | null;
  saveRest(date: string, rest: RestState | null): void;
};

// Kept per account: another athlete signing in on this phone never sees (or sends) these.
const OUTBOX = 'training.outbox';
const PACK = 'training.pack';
const SESSIONS = 'training.sessions';
const SCRATCH = 'training.scratch';
/** Missed-day prompts answered on this phone (shown once, even offline). */
const MISSED = 'training.missed';
/** Typed-but-unlogged values are kept this many days. */
const SCRATCH_DAYS = 2;
const keyFor = (base: string, userId: string) => `${base}.${userId}`;
/** How often to check whether the date rolled over while the app stayed open. */
const DAY_CHECK_MS = 60_000;
const RETRY_MS = 30_000;
const PACK_MAX_AGE_MS = 6 * 3600 * 1000;
/** Local sessions kept for offline resume. */
const KEEP_DAYS = 30;

const TrainingContext = createContext<Ctx | null>(null);

export function todayIn(timeZone: string, now = new Date()): string {
  try {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(now);
  } catch {
    return now.toISOString().slice(0, 10);
  }
}

const yesterdayOf = (date: string) => new Date(Date.parse(`${date}T12:00:00Z`) - 86_400_000).toISOString().slice(0, 10);

/** "Today" in a time zone, kept current: it moves on at midnight, on return to the foreground, and when the zone changes (travel). */
function useToday(timeZone: string) {
  const [today, setToday] = useState(() => todayIn(timeZone));
  useEffect(() => {
    const check = () => setToday(todayIn(timeZone));
    const first = setTimeout(check, 0);
    const interval = setInterval(check, DAY_CHECK_MS);
    const sub = AppState.addEventListener('change', (state) => state === 'active' && check());
    return () => {
      clearTimeout(first);
      clearInterval(interval);
      sub.remove();
    };
  }, [timeZone]);
  return today;
}

const newId = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}${Math.random().toString(36).slice(2, 10)}`;
const isWeekend = (date: string) => [0, 6].includes(new Date(`${date}T12:00:00Z`).getUTCDay());
const WEEKDAYS = ['monday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'friday'] as const;
/** A date's workout day (a weekend date maps to its nearest weekday; only lift days are passed here). */
const dayOf = (date: string) => WEEKDAYS[new Date(`${date}T12:00:00Z`).getUTCDay()];

export function TrainingProvider({ children }: { children: ReactNode }) {
  const { me, status } = useSession();
  const profile = me?.profile ?? null;
  const userId = me?.user.id ?? null;
  const ready = status === 'signedIn' && !!profile && profile.onboarding.nextStep === null && !!me?.user.emailVerified;
  const today = useToday(profile?.timezone ?? 'UTC');
  // Everyone trains with the Full Gym workout (the gym switcher was removed).
  const environment: Environment = 'full';

  const [days, setDays] = useState<Record<string, DayState>>({});
  const [pending, setPending] = useState(0);
  const [online, setOnline] = useState(true);
  const [syncError, setSyncError] = useState<string | null>(null);
  const clearSyncError = useCallback(() => setSyncError(null), []);

  // Kept in refs as well: the sync loop reads the latest values outside React's render.
  const outbox = useRef<Queued[]>([]);
  const sessions = useRef<Record<string, Session>>({});
  const pack = useRef<UpcomingPack | null>(null);
  const loaded = useRef<Promise<void> | null>(null);
  /** Lets one sync run at a time; see singleFlight. */
  const [flushGate] = useState(() => singleFlight<void>());
  /** Whose queue the refs hold. */
  const owner = useRef<string | null>(null);
  const scratch = useRef<Scratch>({});
  const missedSeen = useRef<string[]>([]);
  const scratchTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Another account signed in (or signed out): drop the previous athlete's state from memory.
  // Their unsent work stays on the phone under their id and is sent when they sign in again.
  const [shownFor, setShownFor] = useState(userId);
  if (shownFor !== userId) {
    setShownFor(userId);
    setDays({});
    setPending(0);
    setSyncError(null);
  }

  const persist = useCallback(() => {
    setPending(outbox.current.length);
    const user = owner.current;
    if (!user) return Promise.resolve();
    return Promise.all([writeJson(keyFor(OUTBOX, user), outbox.current), writeJson(keyFor(SESSIONS, user), sessions.current)]);
  }, []);

  /** Loads what the device kept for this account: the queue, local sessions, the offline pack. */
  const restore = useCallback(() => {
    if (owner.current !== userId) {
      owner.current = userId;
      loaded.current = null;
      outbox.current = [];
      sessions.current = {};
      pack.current = null;
      scratch.current = {};
      missedSeen.current = [];
    }
    const user = userId;
    loaded.current ??= (async () => {
      if (!user) return;
      outbox.current = await readJson<Queued[]>(keyFor(OUTBOX, user), []);
      sessions.current = await readJson<Record<string, Session>>(keyFor(SESSIONS, user), {});
      pack.current = await readJson<UpcomingPack | null>(keyFor(PACK, user), null);
      const kept = await readJson<Scratch>(keyFor(SCRATCH, user), {});
      const oldest = new Date(Date.now() - SCRATCH_DAYS * 86_400_000).toISOString().slice(0, 10);
      scratch.current = Object.fromEntries(Object.entries(kept).filter(([date]) => date >= oldest));
      missedSeen.current = await readJson<string[]>(keyFor(MISSED, user), []);
      setPending(outbox.current.length);
    })();
    return loaded.current;
  }, [userId]);

  const planFromPack = useCallback((date: string, env: Environment, bonus: boolean): WorkoutPlan | null => {
    const p = pack.current;
    if (!p) return null;
    if (bonus) return p.bonus[env] ?? null;
    return p.days.find((d) => d.date === date)?.plans[env] ?? null;
  }, []);

  const contextFor = useCallback(
    (session: Session, swap?: Queued['swap']): ReduceContext => ({
      planFor: (env) => planFromPack(session.date, env, session.bonus),
      swap,
    }),
    [planFromPack],
  );

  /** The server's session with this device's unsent mutations on top. */
  const rebase = useCallback(
    (server: Session | null, date: string): Session | null => {
      let session = server;
      for (const queued of outbox.current.filter((q) => q.mutation.date === date)) {
        if (!session) continue;
        session = reduce(session, queued.mutation, contextFor(session, queued.swap));
      }
      return session;
    },
    [contextFor],
  );

  const setDay = useCallback((date: string, patch: Partial<DayState>) => {
    setDays((all) => {
      const base: DayState = all[date] ?? {
        date,
        restDay: false,
        plan: null,
        session: null,
        lastWeights: {},
        offline: false,
      };
      return { ...all, [date]: { ...base, ...patch } };
    });
  }, []);

  const keepSession = useCallback((session: Session | null) => {
    if (!session) return;
    sessions.current[session.date] = session;
    const oldest = Object.keys(sessions.current).sort().slice(0, -KEEP_DAYS);
    for (const date of oldest) delete sessions.current[date];
  }, []);

  const runFlush = useCallback(async (): Promise<void> => {
    try {
      // After a rejected batch, send one at a time to find the bad mutation (and only drop that one).
      let oneByOne = false;
      while (outbox.current.length) {
        const batch = outbox.current.slice(0, oneByOne ? 1 : 200);
        let response;
        try {
          response = await api.sync(batch.map((q) => q.mutation));
        } catch (error) {
          if (error instanceof ApiError && (error.status === 400 || error.status === 413)) {
            console.warn(`[sync] ${error.status} for ${batch.length} change(s): ${error.message}`);
            if (batch.length > 1) {
              oneByOne = true;
              continue;
            }
            // This one mutation can't be read by the server: it would block the queue forever.
            console.warn(`[sync] dropped ${batch[0].mutation.type} for ${batch[0].mutation.date}`);
            setSyncError(`${batch[0].mutation.type} on ${batch[0].mutation.date}: ${error.message}`);
            outbox.current = outbox.current.slice(1);
            await persist();
            continue;
          }
          console.warn(`[sync] failed: ${error instanceof ApiError ? `${error.status} ${error.message}` : String(error)}`);
          throw error;
        }
        for (const result of response.results) {
          if (result.status === 'rejected') {
            const queued = batch.find((q) => q.mutation.id === result.id);
            console.warn(`[sync] rejected ${queued?.mutation.type ?? result.id} for ${queued?.mutation.date}: ${result.error}`);
            setSyncError(`${queued?.mutation.type ?? 'change'} on ${queued?.mutation.date}: ${result.error}`);
          }
        }
        const done = new Set(response.results.map((r) => r.id));
        outbox.current = outbox.current.filter((q) => !done.has(q.mutation.id));
        for (const [date, server] of Object.entries(response.sessions)) {
          const session = rebase(server, date);
          if (session) {
            keepSession(session);
            setDay(date, { session, plan: session.plan, offline: false });
          } else {
            // Discarded: the day keeps its plan, without a session.
            delete sessions.current[date];
            setDays((all) => (all[date] ? { ...all, [date]: { ...all[date], session: null } } : all));
          }
        }
        await persist();
      }
      setOnline(true);
    } catch (error) {
      if (error instanceof ApiError && error.status === 0) setOnline(false);
    }
  }, [persist, rebase, keepSession, setDay]);

  /** Sends the queue; one run at a time, and a call while it runs joins it. */
  const flush = useCallback(() => flushGate(runFlush), [flushGate, runFlush]);

  const refreshPack = useCallback(async () => {
    const age = pack.current ? Date.now() - Date.parse(pack.current.generatedAt) : Infinity;
    if (pack.current?.today === today && age < PACK_MAX_AGE_MS) return;
    try {
      pack.current = await api.upcoming();
      if (owner.current) await writeJson(keyFor(PACK, owner.current), pack.current);
    } catch {
      // Offline: keep the old pack.
    }
  }, [today]);

  // Start-up, and every time the app comes back to the foreground: send the queue, refresh the pack.
  useEffect(() => {
    if (!ready) return;
    const tick = () => {
      restore().then(() => {
        flush();
        refreshPack();
      });
    };
    tick();
    const interval = setInterval(() => {
      if (outbox.current.length) flush();
    }, RETRY_MS);
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') tick();
    });
    return () => {
      clearInterval(interval);
      sub.remove();
    };
  }, [ready, restore, flush, refreshPack]);

  const lastWeightsFromPack = useCallback((env: Environment): LastWeights => {
    const stats = pack.current?.stats ?? [];
    return Object.fromEntries(
      stats
        .filter((s) => s.environment === env && s.lastWeight != null)
        .map((s) => [
          s.exerciseId,
          {
            weight: s.lastWeight!,
            reps: s.lastReps,
            date: s.lastDate,
            best: s.bestWeight,
          },
        ]),
    );
  }, []);

  /**
   * Yesterday's unfinished workout as this phone knows it: its own copy is
   * newer than the server's while changes are still queued, and is all there
   * is offline. Nothing for other dates.
   */
  const unfinishedFor = useCallback((date: string, server: UnfinishedSession | null): UnfinishedSession | null => {
    const yesterday = yesterdayOf(date);
    const local = sessions.current[yesterday];
    if (local?.status === 'completed') return null;
    if (local && hasWork(local)) {
      return {
        date: yesterday,
        title: local.plan.title,
        bonus: local.bonus,
        ...progressOf(local),
        sets: summarize(local, new Map(), new Date()).sets,
      };
    }
    // Discarded here but not sent yet.
    if (outbox.current.some((q) => q.mutation.date === yesterday && q.mutation.type === 'session.discard')) return null;
    return server;
  }, []);

  /** The server's missed-day prompt, unless it was answered on this phone already. */
  const missedFor = useCallback((server: MissedDay | null): MissedDay | null => (server && !missedSeen.current.includes(server.date) ? server : null), []);

  const load = useCallback(
    async (date: string): Promise<DayState> => {
      await restore();
      // Unsent work first, so the server's copy includes it.
      if (outbox.current.some((q) => q.mutation.date === date)) await flush();
      try {
        const res = await api.workoutDay(date);
        // The server doesn't know this session yet (changes still queued): keep the phone's copy.
        const unsent = outbox.current.some((q) => q.mutation.date === date);
        const session = rebase(res.session, date) ?? (unsent ? (sessions.current[date] ?? null) : null);
        if (!res.session && sessions.current[date] && !unsent) {
          console.warn(`[sync] the server has no session for ${date} but this phone does (status ${sessions.current[date].status})`);
        }
        keepSession(session);
        const day: DayState = {
          date,
          restDay: res.restDay,
          plan: session?.plan ?? res.plan,
          session,
          lastWeights: res.lastWeights,
          offline: false,
          unfinished: res.unfinished === undefined ? undefined : unfinishedFor(date, res.unfinished),
          autoClosed: res.autoClosed,
          program: res.program ?? null,
          missed: res.missed === undefined ? undefined : missedFor(res.missed),
        };
        setDays((all) => ({ ...all, [date]: day }));
        setOnline(true);
        return day;
      } catch (error) {
        if (!(error instanceof ApiError && error.status === 0)) throw error;
        setOnline(false);
        const session = sessions.current[date] ?? null;
        const env = session?.environment ?? environment;
        const plan = session?.plan ?? planFromPack(date, env, false);
        const day: DayState = {
          date,
          restDay: !session && isWeekend(date),
          plan,
          session,
          lastWeights: lastWeightsFromPack(env),
          offline: true,
          unfinished: unfinishedFor(date, null),
          program: pack.current?.program ?? null,
        };
        setDays((all) => ({ ...all, [date]: day }));
        return day;
      }
    },
    [restore, flush, rebase, keepSession, environment, planFromPack, lastWeightsFromPack, unfinishedFor, missedFor],
  );

  const dispatch = useCallback<Ctx['dispatch']>(
    (date, input, extra) => {
      const mutation = {
        ...input,
        id: newId(),
        at: new Date().toISOString(),
        date,
      } as Mutation;
      const queued: Queued = { mutation, swap: extra?.swap };
      outbox.current = [...outbox.current, queued];

      if (mutation.type === 'session.discard') {
        delete sessions.current[date];
        setDays((all) => {
          const next = { ...all };
          if (next[date]) next[date] = { ...next[date], session: null };
          // Discarding yesterday's from the Dashboard clears its card.
          for (const [key, day] of Object.entries(next)) if (day.unfinished?.date === date) next[key] = { ...day, unfinished: null };
          return next;
        });
        persist().then(() => flush());
        return;
      }

      // Apply locally: start the session from the plan on screen if needed.
      let session = sessions.current[date] ?? days[date]?.session ?? null;
      if (!session) {
        const bonus = mutation.type === 'session.start' ? (mutation.bonus ?? isWeekend(date)) : isWeekend(date);
        const env = mutation.type === 'session.start' || mutation.type === 'session.environment' ? mutation.environment : environment;
        // Make-up work on a rest day is a session of only that (not the bonus mobility session).
        const base = planFromPack(date, env, bonus) ?? pack.current?.bonus[env] ?? null;
        const plan =
          mutation.type === 'items.add' && isWeekend(date)
            ? base && makeupPlan(base, dayOf(mutation.from))
            : (days[date]?.plan ?? planFromPack(date, env, bonus));
        if (plan) {
          session = startSession(date, plan, env, bonus, mutation.at);
          // The server starts the session from this exact plan, so what's logged here always fits it,
          // even if the exercise library changed while the phone was offline.
          if (mutation.type === 'session.start') {
            queued.mutation = { ...mutation, plan };
          } else {
            const start: Mutation = {
              id: newId(),
              at: mutation.at,
              date,
              type: 'session.start',
              environment: plan.environment,
              bonus: bonus || undefined,
              plan,
            };
            outbox.current = [...outbox.current.slice(0, -1), { mutation: start }, queued];
          }
        }
      }
      if (session) {
        session = reduce(session, mutation, contextFor(session, extra?.swap));
        keepSession(session);
        setDay(date, { session, plan: session.plan, restDay: false });
      }
      persist().then(() => flush());
    },
    [days, environment, planFromPack, contextFor, keepSession, setDay, persist, flush],
  );

  const complete = useCallback<Ctx['complete']>(
    async (date) => {
      dispatch(date, { type: 'session.complete' });
      await Promise.race([flush(), new Promise((resolve) => setTimeout(resolve, 6000))]);
      const session = sessions.current[date];
      if (!session) return null;
      if (session.summary && !outbox.current.some((q) => q.mutation.date === date)) return session.summary;
      // Offline: the same rules, against the bests the pack knows.
      const best = new Map(
        (pack.current?.stats ?? []).filter((s) => s.environment === session.environment && s.bestWeight != null).map((s) => [s.exerciseId, s.bestWeight!]),
      );
      return summarize(session, best, new Date());
    },
    [dispatch, flush],
  );

  /** Writes the scratch pad shortly after the last keystroke (typing shouldn't hit storage on every digit). */
  const persistScratch = useCallback(() => {
    if (scratchTimer.current) clearTimeout(scratchTimer.current);
    scratchTimer.current = setTimeout(() => {
      if (owner.current) writeJson(keyFor(SCRATCH, owner.current), scratch.current).catch(() => undefined);
    }, 300);
  }, []);

  const draftFor = useCallback((date: string, itemKey: string) => scratch.current[date]?.inputs[itemKey], []);
  const saveDraft = useCallback(
    (date: string, itemKey: string, draft: InputDraft) => {
      const day = (scratch.current[date] ??= { inputs: {} });
      day.inputs[itemKey] = draft;
      persistScratch();
    },
    [persistScratch],
  );
  const restFor = useCallback((date: string) => {
    const rest = scratch.current[date]?.rest;
    return rest && rest.endsAt > Date.now() ? rest : null;
  }, []);
  const saveRest = useCallback(
    (date: string, rest: RestState | null) => {
      const day = (scratch.current[date] ??= { inputs: {} });
      day.rest = rest;
      persistScratch();
    },
    [persistScratch],
  );

  const discard = useCallback(
    (date: string) => {
      delete scratch.current[date];
      persistScratch();
      dispatch(date, { type: 'session.discard' });
    },
    [dispatch, persistScratch],
  );
  /** The missed-day prompt was answered: never shown again (here or, once synced, on other devices). */
  const answerMissed = useCallback<Ctx['answerMissed']>(
    (missed, items) => {
      if (items.length) dispatch(today, { type: 'items.add', from: missed.date, items });
      missedSeen.current = [...missedSeen.current.filter((d) => d >= yesterdayOf(yesterdayOf(today))), missed.date];
      if (owner.current) writeJson(keyFor(MISSED, owner.current), missedSeen.current);
      setDays((all) => Object.fromEntries(Object.entries(all).map(([date, day]) => [date, day.missed?.date === missed.date ? { ...day, missed: null } : day])));
      api.missedHandled(missed.date).catch(() => {
        // Offline: this phone remembers; the server may offer it once more on another device.
      });
    },
    [dispatch, today],
  );
  const dismissAutoClosed = useCallback(() => {
    setDays((all) => (all[today]?.autoClosed?.length ? { ...all, [today]: { ...all[today], autoClosed: [] } } : all));
  }, [today]);

  const value = useMemo<Ctx>(
    () => ({
      today,
      days,
      pending,
      online,
      syncError,
      clearSyncError,
      load,
      dispatch,
      complete,
      discard,
      answerMissed,
      dismissAutoClosed,
      draftFor,
      saveDraft,
      restFor,
      saveRest,
    }),
    [today, days, pending, online, syncError, clearSyncError, load, dispatch, complete, discard, answerMissed, dismissAutoClosed, draftFor, saveDraft, restFor, saveRest],
  );
  return <TrainingContext.Provider value={value}>{children}</TrainingContext.Provider>;
}

export function useTraining() {
  const ctx = useContext(TrainingContext);
  if (!ctx) throw new Error('useTraining must be used inside TrainingProvider');
  return ctx;
}
