import { createContext, ReactNode, useContext, useEffect, useMemo, useState } from 'react';

import { api } from '../api/endpoints';
import type { ApiFoodLogEntry, ApiMyRecipe, NutritionGuide, RecipeIngredient } from '../api/nutritionTypes';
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
export type LogItem = Macros & { id: string; date: string; slot: Slot; name: string; source: 'guide' | 'preset' | 'custom' | 'recipe' };

// Daily targets for a strength day (sample until the nutrition engine is connected).
export const TARGETS: Macros = { kcal: 2600, p: 150, c: 320, f: 80 };

export type GuideMeal = Macros & {
  slot: Slot;
  time: string;
  name: string;
  /** Radial placeholder colours for the meal photo tile (shown until, or without, a photo). */
  tint: [string, string];
  /** The recipe's photo, original page and author (credited on the card). */
  image?: string | null;
  sourceUrl?: string | null;
  sourceName?: string | null;
  /** The recipe behind the meal (opens the Recipe screen). */
  recipeId: string;
  /** The calories and macros are for this many servings of the recipe. */
  servings: number;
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

// The built-in recipes, one serving each (numbers from their ingredients, backend/src/nutrition/built-in-recipes.ts): shown offline until the server's guide arrives.
export const GUIDE: GuideMeal[] = [
  { slot: 'breakfast', time: '7:00 AM', name: 'Greek Yogurt Parfait', kcal: 368, p: 25, c: 45, f: 11, tint: TINTS.breakfast, recipeId: 'aoc-greek-yogurt-parfait', servings: 1 },
  { slot: 'lunch', time: '12:00 PM', name: 'Turkey Avocado Wrap', kcal: 513, p: 33, c: 45, f: 23, tint: TINTS.lunch, recipeId: 'aoc-turkey-avocado-wrap', servings: 1 },
  { slot: 'pre', time: '2:00 PM', name: 'Banana Oat Power Bowl', kcal: 369, p: 13, c: 69, f: 7, tint: TINTS.pre, recipeId: 'aoc-banana-oat-power-bowl', servings: 1 },
  { slot: 'post', time: '6:30 PM', name: 'Chicken Teriyaki Rice Bowl', kcal: 451, p: 43, c: 56, f: 5, tint: TINTS.post, recipeId: 'aoc-chicken-teriyaki-rice-bowl', servings: 1 },
  { slot: 'dinner', time: '7:30 PM', name: 'Salmon & Sweet Potato', kcal: 514, p: 37, c: 41, f: 23, tint: TINTS.dinner, recipeId: 'aoc-salmon-sweet-potato', servings: 1 },
];

/** Quick picks: what's in each, and its numbers from USDA FoodData Central values for those amounts. */
export const PRESETS: (Macros & { name: string; contents: string })[] = [
  { name: 'Banana + Honey Toast', contents: '1 slice whole-wheat toast, ½ banana, 1 tsp honey, ½ tbsp peanut butter', kcal: 198, p: 7, c: 34, f: 5 },
  { name: 'Protein Shake', contents: '1 scoop (30 g) whey protein, with water', kcal: 106, p: 23, c: 2, f: 0 },
  { name: 'Chocolate Milk', contents: '1 cup (250 ml) reduced-fat chocolate milk', kcal: 190, p: 7, c: 30, f: 5 },
  { name: 'Trail Mix', contents: '⅓ cup (50 g) trail mix', kcal: 231, p: 7, c: 22, f: 15 },
  { name: 'Turkey Sandwich', contents: '2 slices whole-wheat toast, 3 oz turkey, 1 slice cheddar, lettuce, tomato', kcal: 370, p: 34, c: 31, f: 12 },
  { name: 'Rice Cakes + PB', contents: '2 brown rice cakes, 1 tbsp peanut butter', kcal: 165, p: 5, c: 18, f: 9 },
];

export type MyRecipe = ApiMyRecipe;

/** Defined once: the synced list reloads when its sort changes. */
const byName = (a: MyRecipe, b: MyRecipe) => a.name.localeCompare(b.name);

/** Whole-recipe totals from the ingredients (grams × values per 100 g); `null` if any ingredient's values are missing. */
export function recipeTotals(ingredients: Pick<RecipeIngredient, 'grams' | 'per100'>[]): Macros | null {
  if (ingredients.some((i) => !i.per100)) return null;
  const sum = (k: keyof Macros) => ingredients.reduce((t, i) => t + ((i.per100?.[k] ?? 0) * i.grams) / 100, 0);
  return { kcal: sum('kcal'), p: sum('p'), c: sum('c'), f: sum('f') };
}

export const scaleMacros = (m: Macros, by: number): Macros => ({
  kcal: Math.round(m.kcal * by),
  p: Math.round(m.p * by),
  c: Math.round(m.c * by),
  f: Math.round(m.f * by),
});

const FRACTIONS: [number, string][] = [
  [0, ''],
  [0.25, '¼'],
  [1 / 3, '⅓'],
  [0.5, '½'],
  [2 / 3, '⅔'],
  [0.75, '¾'],
  [1, ''],
];

/** 1.5 → "1½", 0.33 → "⅓"; anything else to one decimal. */
export function fmtNumber(x: number): string {
  return kitchen(x, 0.04).text;
}

/** The nearest everyday fraction, if within `tolerance`; `exact` when it's that fraction. */
function kitchen(x: number, tolerance: number): { text: string; exact: boolean } {
  const whole = Math.floor(x);
  const [frac, glyph] = FRACTIONS.reduce((best, f) => (Math.abs(x - whole - f[0]) < Math.abs(x - whole - best[0]) ? f : best));
  const off = Math.abs(x - whole - frac);
  if (off > tolerance) return { text: String(Math.round(x * 10) / 10), exact: true };
  const w = whole + (frac === 1 ? 1 : 0);
  return { text: w === 0 ? glyph || '0' : `${w}${glyph}`, exact: off < 0.01 };
}

/** An ingredient amount: grams and millilitres as whole numbers; kitchen measures in fractions, "~" when rounded to one. */
export function fmtQty(amount: number, unit: string): string {
  if (/^(g|ml|kg|l)$/i.test(unit)) return `${amount >= 10 ? Math.round(amount) : Math.round(amount * 10) / 10} ${unit}`;
  const k = kitchen(amount, 0.09);
  const n = `${k.exact ? '' : '~'}${k.text}`;
  // Scaled from a recipe's "2½ cups": "½ cup".
  const u = amount <= 1 ? unit.replace(/^(cup|tsp|tbsp|slice|serving|clove|can|piece|stalk|sprig|leaf|handful|pinch|dash|large|medium|small)s$/i, '$1') : unit;
  return u ? `${n} ${u}` : n;
}

export const fmtServings = (n: number) => `${fmtNumber(n)} serving${n > 1 ? 's' : ''}`;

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
  /** The athlete's own recipes (saved to the account, kept on the phone). */
  recipes: MyRecipe[];
  saveRecipe: (recipe: Omit<MyRecipe, 'perServing' | 'updatedAt'>) => void;
  removeRecipe: (id: string) => void;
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
  const recipeList = useSyncedList<MyRecipe>({
    name: 'recipes',
    userId,
    ready,
    fetchAll: () => api.myRecipes(),
    // Only ids, names and grams go to the server; it looks the numbers up again.
    put: (r) => api.putMyRecipe(r.id, { name: r.name, servings: r.servings, ingredients: r.ingredients.map(({ id, name, grams }) => ({ id, name, grams })) }),
    remove: (id) => api.deleteMyRecipe(id),
    sort: byName,
  });
  const { items: recipes, upsert: upsertRecipe, remove: removeRecipe } = recipeList;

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
      ? served.meals.map((m) => ({
          slot: m.slot,
          time: m.time,
          name: m.name,
          kcal: m.kcal,
          p: m.p,
          c: m.c,
          f: m.f,
          tint: TINTS[m.slot],
          image: m.image,
          sourceUrl: m.sourceUrl,
          sourceName: m.sourceName,
          recipeId: m.recipeId,
          servings: m.servings,
        }))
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
      recipes,
      saveRecipe: (r) => {
        const totals = recipeTotals(r.ingredients);
        upsertRecipe({ ...r, perServing: totals && scaleMacros(totals, 1 / r.servings), updatedAt: new Date().toISOString() });
      },
      removeRecipe,
    };
  }, [items, served, today, pending, upsert, remove, recipes, upsertRecipe, removeRecipe]);
  return <NutritionContext.Provider value={value}>{children}</NutritionContext.Provider>;
}

export function useNutrition() {
  const ctx = useContext(NutritionContext);
  if (!ctx) throw new Error('useNutrition must be used inside NutritionProvider');
  return ctx;
}

const fromApi = (e: ApiFoodLogEntry): LogItem => ({ id: e.id, date: e.date, slot: e.slot, name: e.name, kcal: e.kcal, p: e.p, c: e.c, f: e.f, source: e.source });

export const macroLine = (m: Macros) => `P ${m.p} · C ${m.c} · F ${m.f}`;
