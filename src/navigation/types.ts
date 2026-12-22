import type { NavigatorScreenParams } from '@react-navigation/native';

import type { Slot as MealSlot } from '../state/nutrition';

export type MainTabParamList = {
  Home: undefined;
  WorkoutTab: undefined;
  // Not built yet — rendered by ComingSoonScreen.
  CalendarTab: undefined;
  ProgressTab: { tab?: 'pr' | 'metrics' | 'stats' | 'history' } | undefined;
  NutritionTab: { tab?: 'guide' | 'log' | 'timing' } | undefined;
};

export type WorkoutSummaryParams = {
  minutes: number;
  sets: number;
  volume: number;
  prs: { lift: string; value: number; delta: number }[];
  /** Name of the phase this session unlocked, if any. */
  unlocked?: string;
  /** Overrides the "Workout complete" heading (e.g. after a 3RM test). */
  title?: string;
  /** False when the workout was finished early and doesn't count toward the streak. */
  counted?: boolean;
  /** The finished workout's name (it may not be today's, e.g. yesterday's resumed). */
  planTitle?: string;
  /** Lifts below the athlete's best this time: they come back in the next workout. */
  redo?: { lift: string; value: number | null; best: number | null }[];
};

export type RootStackParamList = {
  Login: undefined;
  SignUp: undefined;
  ForgotPassword: undefined;
  /** The 6-digit code emailed after sign-up (and once for older unverified accounts). */
  VerifyEmail: undefined;

  Terms: undefined;
  SportSelect: undefined;
  PositionSelect: undefined;
  AthleteProfile: undefined;
  TrainingGoal: undefined;
  Season: undefined;
  /** The personalised steps the API returned for this athlete. */
  ProgramBuild: { steps?: string[] } | undefined;

  Main: NavigatorScreenParams<MainTabParamList> | undefined;
  /** A day's workout (today by default); `bonus` starts the weekend mobility session. */
  Workout: { date?: string; bonus?: boolean } | undefined;
  SwapExercise: { date: string; itemKey: string; exerciseId: string };
  /** `cues` from the plan are shown when the video can't be loaded (offline). */
  FormVideo: { exerciseId: string; name?: string; cues?: string[] };
  ThreeRMTest: undefined;
  GameDay: { dayAfterGame?: boolean } | undefined;
  WorkoutComplete: WorkoutSummaryParams;

  EventSheet: { id?: string; date?: string } | undefined;
  Skills: undefined;
  PracticePlan: { templateId: string };
  ArmCare: undefined;
  LogMetric: { metric?: string } | undefined;
  CustomMetric: { id?: string } | undefined;
  AddFood: undefined;
  /** A meal guide recipe; `servings` is the suggested portion. */
  Recipe: { recipeId: string; slot: MealSlot; servings?: number; name?: string };
  /** New recipe, or edit one of the athlete's own. */
  RecipeBuilder: { recipeId?: string } | undefined;

  Settings: undefined;
  EditProfile: undefined;
  ChangeSport: undefined;
  Notifications: undefined;
  /** The bell: the latest reminders (sheet), and the full list. */
  InboxPeek: undefined;
  Inbox: undefined;
  Subscription: undefined;
  Paywall: { plan?: 'annual' | 'monthly' } | undefined;
  DeleteAccount: undefined;
  DeletionScheduled: undefined;
};
