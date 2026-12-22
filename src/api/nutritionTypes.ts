/** What the nutrition API answers with (backend/src/nutrition). */

export type Slot = 'breakfast' | 'lunch' | 'pre' | 'post' | 'dinner';
export type Macros = { kcal: number; p: number; c: number; f: number };

export interface ApiGuideMeal extends Macros {
  slot: Slot;
  time: string;
  name: string;
  image: string | null;
  /** The recipe's original page and author: shown as credit (Spoonacular's terms). */
  sourceUrl: string | null;
  sourceName: string | null;
  readyInMinutes: number | null;
  /** `built_in`: one of the app's own recipes. */
  source: 'spoonacular' | 'built_in';
  /** Opens with `api.recipe`. */
  recipeId: string;
  /** The calories and macros are for this many servings of the recipe. */
  servings: number;
}

export interface NutritionGuide {
  date: string;
  dayType: 'strength' | 'speed' | 'rest';
  targets: Macros;
  meals: ApiGuideMeal[];
  source: 'spoonacular' | 'mixed' | 'built_in';
}

export interface Measure {
  amount: number;
  unit: string;
}

/** A recipe in full. Ingredient amounts are for all `servings`. */
export interface RecipeDetail {
  id: string;
  name: string;
  image: string | null;
  readyInMinutes: number | null;
  servings: number;
  perServing: Macros;
  ingredients: { name: string; us: Measure | null; metric: Measure | null }[];
  steps: string[];
  source: 'spoonacular' | 'built_in';
  sourceName: string | null;
  sourceUrl: string | null;
}

/** A food from Spoonacular's ingredient search. `unit`: the portion offered first (`null`: grams only). */
export interface FoodResult {
  id: number;
  name: string;
  image: string | null;
  unit: string | null;
}

/** `configured: false`: the server has no Spoonacular key, so only presets are offered. */
export interface FoodSearch {
  configured: boolean;
  results: FoodResult[];
}

/** One food's values per 100 g, and what one portion weighs ("1 medium" = 118 g). */
export interface FoodDetail {
  id: number;
  name: string;
  per100: Macros;
  portion: { label: string; grams: number } | null;
}

/** As saved: Spoonacular's ingredient id, its name and the grams (no nutrition, per Spoonacular's terms). */
export interface RecipeIngredientInput {
  id: number;
  name: string;
  grams: number;
}

/** With today's values per 100 g from Spoonacular; `null` while they can't be had. */
export interface RecipeIngredient extends RecipeIngredientInput {
  per100: Macros | null;
}

export interface ApiMyRecipeInput {
  name: string;
  servings: number;
  ingredients: RecipeIngredientInput[];
}

export interface ApiMyRecipe {
  id: string;
  name: string;
  servings: number;
  ingredients: RecipeIngredient[];
  /** `null` while Spoonacular can't give an ingredient's numbers. */
  perServing: Macros | null;
  updatedAt: string;
}

export type LogSlot = Slot | 'snack';
/** `recipe`: one of the athlete's own recipes. */
export type LogSource = 'guide' | 'preset' | 'custom' | 'recipe';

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
