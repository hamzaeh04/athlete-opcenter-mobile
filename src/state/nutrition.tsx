import { createContext, ReactNode, useContext, useEffect, useMemo, useState } from 'react';

import { api } from '../api/endpoints';
import type { ApiFoodLogEntry, NutritionGuide } from '../api/nutritionTypes';
import { newItemId, useSyncedList } from '../sync/syncedList';
import { useSession } from './session';
import { useTraining } from './training';

export type Slot = 'breakfast' | 'lunch' | 'pre' | 'post' | 'dinner' | 'snack';

export const SLOTS: { id: Slot; label: string }[] = [
  { id: 'breakfast', label: 'Breakfast' },
  { id: 'lunch', label: 'Lunch' },
  { id: 'pre', label: 'Pre-workout' },
  { id: 'post', label: 'Post-workout' },
  { id: 'dinner', label: 'Dinner' },
  { id: 'snack', label: 'Snack' },
];

export type Macros = { kcal: number; p: number; c: number; f: number };
export type LogItem = Macros & { id: string; date: string; slot: Slot; name: string; source: 'guide' | 'preset' | 'custom' };

// Daily targets for a strength day (sample until the nutrition engine is connected).
export const TARGETS: Macros = { kcal: 2600, p: 150, c: 320, f: 80 };

export type GuideMeal = Macros & {
  slot: Slot;
  time: string;
  name: string;
  /** Radial placeholder colours for the meal photo tile (shown until, or without, a photo). */
  tint: [string, string];
  /** The recipe's photo and page, from Spoonacular. */
  image?: string | null;
  sourceUrl?: string | null;
};

/** Placeholder tile colours by meal. */
export const TINTS: Record<Slot, [string, string]> = {
  snack: ['#8aa23a', '#24300f'],
  breakfast: ['#c9922e', '#3a2a10'],
  lunch: ['#8aa23a', '#24300f'],
  pre: ['#c9922e', '#3a2a10'],
  post: ['#b5562e', '#3a1a10'],
  dinner: ['#d2703a', '#2e1a12'],
};

export const GUIDE: GuideMeal[] = [
  { slot: 'breakfast', time: '7:00 AM', name: 'Greek Yogurt Parfait', kcal: 400, p: 20, c: 70, f: 15, tint: ['#c9922e', '#3a2a10'] },
  { slot: 'lunch', time: '12:00 PM', name: 'Turkey Avocado Wrap', kcal: 910, p: 45, c: 95, f: 30, tint: ['#8aa23a', '#24300f'] },
  { slot: 'pre', time: '2:00 PM', name: 'Banana Oat Power Bowl', kcal: 450, p: 25, c: 60, f: 10, tint: ['#c9922e', '#3a2a10'] },
  { slot: 'post', time: '6:30 PM', name: 'Chicken Teriyaki Rice Bowl', kcal: 520, p: 40, c: 65, f: 12, tint: ['#b5562e', '#3a1a10'] },
  { slot: 'dinner', time: '7:30 PM', name: 'Salmon & Sweet Potato', kcal: 780, p: 45, c: 90, f: 25, tint: ['#d2703a', '#2e1a12'] },
];

export const PRESETS: (Macros & { name: string })[] = [
  { name: 'Banana + Honey Toast', kcal: 210, p: 8, c: 30, f: 6 },
  { name: 'Protein Shake', kcal: 150, p: 20, c: 5, f: 4 },
  { name: 'Chocolate Milk', kcal: 190, p: 8, c: 26, f: 5 },
  { name: 'Trail Mix', kcal: 280, p: 8, c: 24, f: 18 },
  { name: 'Turkey Sandwich', kcal: 420, p: 30, c: 45, f: 12 },
  { name: 'Rice Cakes + PB', kcal: 230, p: 7, c: 24, f: 12 },
];

type Ctx = {
  /** Today's meals and targets: from the server, else the built-in ones. */
  guide: GuideMeal[];
  targets: Macros;
  dayType: 'strength' | 'speed' | 'rest';
  /** Today's entries. */
  log: LogItem[];
  add: (item: Omit<LogItem, 'id' | 'date'>) => void;
  remove: (id: string) => void;
  totals: Macros;
  /** Entries waiting for a connection. */
  pending: number;
};

const NutritionContext = createContext<Ctx | null>(null);

export function NutritionProvider({ children }: { children: ReactNode }) {
  const { me, status } = useSession();
  const { today } = useTraining();
  const [served, setServed] = useState<NutritionGuide | null>(null);
  const userId = me?.user.id ?? null;
  const ready = status === 'signedIn' && !!me?.profile && me.profile.onboarding.nextStep === null && !!me.user.emailVerified;

  // The food log is saved to the account and kept on the phone, so it works offline like the calendar.
  const list = useSyncedList<LogItem>({
    name: 'foodlog',
    userId,
    ready,
    fetchAll: async () => (await api.foodLog()).map(fromApi),
    put: (e) => api.putFoodLog(e.id, { date: e.date, slot: e.slot, name: e.name, kcal: e.kcal, p: e.p, c: e.c, f: e.f, source: e.source }),
    remove: (id) => api.deleteFoodLog(id),
  });
  const { items, upsert, remove, pending } = list;

  // Today's guide, once signed in and again each new day. Offline or on an error the built-in meals stay.
  useEffect(() => {
    if (!ready) return;
    let active = true;
    api
      .nutritionGuide(today)
      .then((guide) => active && setServed(guide))
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [ready, userId, today]);

  const value = useMemo<Ctx>(() => {
    const log = items.filter((i) => i.date === today);
    const totals = log.reduce((t, i) => ({ kcal: t.kcal + i.kcal, p: t.p + i.p, c: t.c + i.c, f: t.f + i.f }), { kcal: 0, p: 0, c: 0, f: 0 });
    const guide: GuideMeal[] = served
      ? served.meals.map((m) => ({ slot: m.slot, time: m.time, name: m.name, kcal: m.kcal, p: m.p, c: m.c, f: m.f, tint: TINTS[m.slot], image: m.image, sourceUrl: m.sourceUrl }))
      : GUIDE;
    return {
      guide,
      targets: served?.targets ?? TARGETS,
      dayType: served?.dayType ?? 'strength',
      log,
      totals,
      pending,
      add: (item) => upsert({ ...item, id: newItemId('food'), date: today }),
      remove,
    };
  }, [items, served, today, pending, upsert, remove]);
  return <NutritionContext.Provider value={value}>{children}</NutritionContext.Provider>;
}

export function useNutrition() {
  const ctx = useContext(NutritionContext);
  if (!ctx) throw new Error('useNutrition must be used inside NutritionProvider');
  return ctx;
}

const fromApi = (e: ApiFoodLogEntry): LogItem => ({ id: e.id, date: e.date, slot: e.slot, name: e.name, kcal: e.kcal, p: e.p, c: e.c, f: e.f, source: e.source });

export const macroLine = (m: Macros) => `P ${m.p} · C ${m.c} · F ${m.f}`;
