/** What the nutrition API answers with (backend/src/nutrition). */

export type Slot = 'breakfast' | 'lunch' | 'pre' | 'post' | 'dinner';
export type Macros = { kcal: number; p: number; c: number; f: number };

export interface ApiGuideMeal extends Macros {
  slot: Slot;
  time: string;
  name: string;
  image: string | null;
  /** The recipe's page: Spoonacular asks apps to link back. */
  sourceUrl: string | null;
  readyInMinutes: number | null;
  source: 'spoonacular' | 'sample';
}

export interface NutritionGuide {
  date: string;
  dayType: 'strength' | 'speed' | 'rest';
  targets: Macros;
  meals: ApiGuideMeal[];
  source: 'spoonacular' | 'mixed' | 'sample';
}

/** `configured: false`: the server has no Spoonacular key, so only presets are offered. */
export interface FoodSearch {
  configured: boolean;
  results: { id: number; name: string; image: string | null }[];
}

export interface FoodItem extends Macros {
  id: number;
  name: string;
  amount: number;
  unit: 'g' | 'oz';
}

export type LogSlot = Slot | 'snack';
export type LogSource = 'guide' | 'preset' | 'custom';

export interface ApiFoodLogInput extends Macros {
  date: string;
  slot: LogSlot;
  name: string;
  source: LogSource;
}

export interface ApiFoodLogEntry extends ApiFoodLogInput {
  id: string;
  updatedAt: string;
}
