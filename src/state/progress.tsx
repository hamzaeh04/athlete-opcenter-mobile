import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useState } from 'react';

import { api } from '../api/endpoints';
import type { ApiCustomMetric, ApiMetricEntry, MetricId, MetricUnit, ProgressOverview } from '../api/m3Types';
import { readJson, writeJson } from '../sync/storage';
import { useSyncedList } from '../sync/syncedList';
import { useSession } from './session';

export type { MetricId };

export type MetricDef = {
  id: MetricId;
  name: string;
  unit: MetricUnit;
  /** Lower is better for timed metrics. */
  lowerIsBetter?: boolean;
  sports: ('baseball' | 'softball' | 'soccer')[];
  /** Added by the athlete: shown for every sport, and can be renamed or deleted. */
  custom?: boolean;
};

const DIAMOND = ['baseball', 'softball'] as MetricDef['sports'];

/** SOW 4.9: Baseball/Softball and Soccer metrics. */
export const METRICS: MetricDef[] = [
  { id: 'bat', name: 'Bat speed', unit: 'mph', sports: DIAMOND },
  { id: 'exit', name: 'Exit velocity', unit: 'mph', sports: DIAMOND },
  { id: 'pitch', name: 'Pitch speed', unit: 'mph', sports: DIAMOND },
  { id: 'throw', name: 'Throwing velocity', unit: 'mph', sports: DIAMOND },
  { id: 'dash60', name: '60-yard dash', unit: 's', lowerIsBetter: true, sports: DIAMOND },
  { id: 'pop', name: 'Pop time', unit: 's', lowerIsBetter: true, sports: DIAMOND },
  { id: 'sprint30', name: '30-yard sprint', unit: 's', lowerIsBetter: true, sports: ['soccer'] },
  { id: 'vertical', name: 'Vertical jump', unit: 'in', sports: ['soccer'] },
  { id: 'broad', name: 'Broad jump', unit: 'in', sports: ['soccer'] },
];

/** The metrics for a sport (all of them when it isn't known). */
export const metricsFor = (sport: string | null | undefined) => METRICS.filter((m) => !sport || m.sports.includes(sport as MetricDef['sports'][number]));

export type MetricEntry = { id: string; metric: MetricId; value: number; date: string; method?: string };

/** Ranking tiers (shown once a group has enough athletes; benchmarking is Milestone 5). */
export const TIERS = ['Below', 'Avg', 'Above', 'Top 25', 'Top 15', 'Top 10'] as const;

const byDate = (a: MetricEntry, b: MetricEntry) => a.date.localeCompare(b.date);
const byId = (a: ApiCustomMetric, b: ApiCustomMetric) => a.id.localeCompare(b.id);
const fromApi = (m: ApiMetricEntry): MetricEntry => ({ id: m.id, metric: m.metric, value: m.value, date: m.date, method: m.method ?? undefined });
const toApi = (m: MetricEntry): ApiMetricEntry => ({ id: m.id, metric: m.metric, value: m.value, date: m.date, method: m.method ?? null });

type Ctx = {
  /** PRs, stats and history from finished workouts (`null` until first loaded). */
  overview: ProgressOverview | null;
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
  entries: MetricEntry[];
  /** The metrics shown: the sport's built-in ones, then the athlete's own. */
  defs: MetricDef[];
  /** Adds one of the athlete's own metrics, or renames it. */
  saveMetric: (m: ApiCustomMetric) => void;
  /** Deletes one of the athlete's own metrics and its logged values. */
  removeMetric: (id: string) => void;
  /** A metric change the server refused: its reason. */
  metricError: string | null;
  clearMetricError: () => void;
  /** Metric changes not sent yet (no connection). */
  metricsPending: number;
  log: (e: MetricEntry) => void;
  removeEntry: (id: string) => void;
};

const ProgressContext = createContext<Ctx | null>(null);
const KEY = 'progress.overview';

export function ProgressProvider({ children }: { children: ReactNode }) {
  const { me, status } = useSession();
  const userId = me?.user.id ?? null;
  const ready = status === 'signedIn' && !!me?.profile && me.profile.onboarding.nextStep === null && !!me.user.emailVerified;
  const [overview, setOverview] = useState<ProgressOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [shownFor, setShownFor] = useState(userId);
  if (shownFor !== userId) {
    setShownFor(userId);
    setOverview(null);
    setLoading(true);
  }

  const refresh = useCallback(async () => {
    if (!ready || !userId) return;
    try {
      const next = await api.progress();
      setOverview(next);
      setError(null);
      writeJson(`${KEY}.${userId}`, next).catch(() => undefined);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Couldn’t load your progress.');
    } finally {
      setLoading(false);
    }
  }, [ready, userId]);

  useEffect(() => {
    let active = true;
    if (!ready || !userId) return;
    readJson<ProgressOverview | null>(`${KEY}.${userId}`, null).then((saved) => {
      if (!active) return;
      if (saved) {
        setOverview(saved);
        setLoading(false);
      }
      refresh();
    });
    return () => {
      active = false;
    };
  }, [ready, userId, refresh]);

  const metrics = useSyncedList<MetricEntry>({
    name: 'metrics',
    userId,
    ready,
    fetchAll: async () => (await api.metrics()).map(fromApi),
    put: (m) => api.putMetric(toApi(m)),
    remove: (id) => api.deleteMetric(id),
    sort: byDate,
  });
  const { items, upsert, remove } = metrics;
  // Ids start with the time they were made, so this is the order they were added in.
  const own = useSyncedList<ApiCustomMetric>({
    name: 'customMetrics',
    userId,
    ready,
    fetchAll: api.customMetrics,
    put: api.putCustomMetric,
    remove: (id) => api.deleteCustomMetric(id),
    sort: byId,
  });
  const { items: ownItems, upsert: saveMetric, remove: removeMetric } = own;
  const sport = me?.profile?.activeSport;
  const defs = useMemo<MetricDef[]>(() => [...metricsFor(sport), ...ownItems.map((m) => ({ ...m, sports: [], custom: true }))], [sport, ownItems]);
  const rejected = metrics.rejected ?? own.rejected;
  const pending = metrics.pending + own.pending;
  const clearMetrics = metrics.clearRejected;
  const clearOwn = own.clearRejected;
  const clearRejected = useCallback(() => {
    clearMetrics();
    clearOwn();
  }, [clearMetrics, clearOwn]);

  const value = useMemo<Ctx>(
    () => ({ overview, loading, error, refresh, entries: items, defs, saveMetric, removeMetric, metricError: rejected, clearMetricError: clearRejected, metricsPending: pending, log: upsert, removeEntry: remove }),
    [overview, loading, error, refresh, items, defs, saveMetric, removeMetric, rejected, clearRejected, pending, upsert, remove],
  );
  return <ProgressContext.Provider value={value}>{children}</ProgressContext.Provider>;
}

export function useProgress() {
  const ctx = useContext(ProgressContext);
  if (!ctx) throw new Error('useProgress must be used inside ProgressProvider');
  return ctx;
}

export function trendOf(def: MetricDef, values: number[]): 'up' | 'flat' | 'down' {
  if (values.length < 2) return 'flat';
  const delta = values[values.length - 1] - values[values.length - 2];
  const better = def.lowerIsBetter ? -delta : delta;
  if (Math.abs(delta) < 0.5 && (def.unit === 'mph' || def.unit === 'km/h')) return 'flat';
  if (better > 0) return 'up';
  if (better < 0) return 'down';
  return 'flat';
}

/**
 * The training-correlation insight (SOW 4.9): the metric that improved most
 * since its first entry, with the workouts done over the same time.
 */
export function insightFrom(entries: MetricEntry[], defs: MetricDef[], workoutsSince: (date: string) => number) {
  let best: { def: MetricDef; change: number; relative: number; since: string; workouts: number } | null = null;
  for (const def of defs) {
    const list = entries.filter((e) => e.metric === def.id);
    if (list.length < 2) continue;
    const change = list[list.length - 1].value - list[0].value;
    const better = def.lowerIsBetter ? -change : change;
    if (better <= 0) continue;
    const relative = better / list[0].value;
    // Compared as a share of the starting value, so mph and seconds can be weighed against each other.
    if (!best || relative > best.relative) {
      best = { def, change, relative, since: list[0].date, workouts: workoutsSince(list[0].date) };
    }
  }
  return best;
}
