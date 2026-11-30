import { createContext, ReactNode, useContext, useMemo, useState } from 'react';

export type MetricId = 'bat' | 'exit' | 'pitch' | 'throw' | 'dash60' | 'pop';

export type MetricDef = {
  id: MetricId;
  name: string;
  unit: 'mph' | 's';
  /** Lower is better for timed metrics. */
  lowerIsBetter?: boolean;
};

export const METRICS: MetricDef[] = [
  { id: 'bat', name: 'Bat speed', unit: 'mph' },
  { id: 'exit', name: 'Exit velocity', unit: 'mph' },
  { id: 'pitch', name: 'Pitch speed', unit: 'mph' },
  { id: 'throw', name: 'Throwing velocity', unit: 'mph' },
  { id: 'dash60', name: '60-yard dash', unit: 's', lowerIsBetter: true },
  { id: 'pop', name: 'Pop time', unit: 's', lowerIsBetter: true },
];

export type MetricEntry = { metric: MetricId; value: number; date: Date; method?: string };

export const TIERS = ['Below', 'Avg', 'Above', 'Top 25', 'Top 15', 'Top 10'] as const;

// Sample cut-offs (lb) for Female · 14–18 until the rankings service is live.
const TIER_CUTOFFS: Record<string, number[]> = {
  'Back Squat': [95, 120, 145, 165, 185, 205],
  'Bench Press': [65, 95, 125, 145, 160, 180],
  'Trap Bar Deadlift': [135, 165, 195, 225, 250, 275],
};

/** Index into TIERS for a 3RM, or -1 if the lift has no cut-offs. */
export function tierFor(lift: string, value: number) {
  const cuts = TIER_CUTOFFS[lift];
  if (!cuts) return -1;
  let tier = 0;
  cuts.forEach((c, i) => {
    if (value >= c) tier = i;
  });
  return tier;
}

// Rankings unlock per group once 50 athletes have logged a 3RM.
export const RANKING_THRESHOLD = 50;
export const GROUP_COUNTS: Record<string, number> = { baseball: 64, softball: 31, soccer: 31 };

function daysAgo(n: number) {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return d;
}

const SEED: MetricEntry[] = [
  ...[56, 58, 60, 59, 62, 64].map((v, i) => ({ metric: 'bat' as const, value: v, date: daysAgo(70 - i * 12) })),
  ...[72, 73, 72, 75, 76, 78].map((v, i) => ({ metric: 'exit' as const, value: v, date: daysAgo(70 - i * 12) })),
  ...[60, 60.5, 60.3, 60.8, 61].map((v, i) => ({ metric: 'pitch' as const, value: v, date: daysAgo(60 - i * 12) })),
  ...[7.9, 7.7, 7.6, 7.4].map((v, i) => ({ metric: 'dash60' as const, value: v, date: daysAgo(50 - i * 14) })),
];

export const SESSIONS = [
  { date: daysAgo(3), title: 'Upper Body Power', minutes: 45 },
  { date: daysAgo(5), title: 'Lower Body Strength', minutes: 40 },
  { date: daysAgo(8), title: 'Speed & Agility', minutes: 35 },
  { date: daysAgo(10), title: 'Upper Body Strength', minutes: 42 },
];

export const WEEKLY_WORKOUTS = [2, 3, 4, 3, 5, 4, 3, 4];

export const MONTHLY_PR: Record<string, number[]> = {
  'Back Squat': [145, 155, 160, 168, 175, 185],
  'Bench Press': [105, 110, 115, 120, 125, 135],
};

type Ctx = {
  entries: MetricEntry[];
  log: (e: MetricEntry) => void;
};

const ProgressContext = createContext<Ctx | null>(null);

export function ProgressProvider({ children }: { children: ReactNode }) {
  const [entries, setEntries] = useState(SEED);
  const value = useMemo<Ctx>(() => ({ entries, log: (e) => setEntries((list) => [...list, e]) }), [entries]);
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
  if (Math.abs(delta) < 0.5 && def.unit === 'mph') return 'flat';
  if (better > 0) return 'up';
  if (better < 0) return 'down';
  return 'flat';
}
