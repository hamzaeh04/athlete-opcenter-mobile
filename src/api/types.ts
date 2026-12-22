/** Shapes the API answers with (backend/src/athletes/athlete-profile.response.ts). */

export type ApiGoal = 'gain_muscle' | 'get_lean' | 'get_stronger' | 'improve_speed' | 'more_flexibility';
export type TrainingPhase = 'off_season' | 'pre_season' | 'in_season';
export type Weekday = 'monday' | 'tuesday' | 'wednesday' | 'thursday' | 'friday' | 'saturday' | 'sunday';
export type OnboardingStep = 'terms' | 'sports' | 'positions' | 'profile' | 'goal' | 'season' | 'build';

export interface ApiUser {
  id: string;
  email: string;
  emailVerified: boolean;
  role: 'athlete' | 'admin';
}

export interface ApiProfile {
  name: string | null;
  dateOfBirth: string | null;
  age: number | null;
  ageBracket: 'junior' | 'intermediate' | 'senior' | null;
  gender: 'male' | 'female' | null;
  sports: string[];
  primarySport: string | null;
  activeSport: string | null;
  positions: Record<string, string>;
  heightIn: number | null;
  weightLb: number | null;
  units: 'imperial' | 'metric';
  environment: 'full' | 'home' | 'bodyweight';
  goal: ApiGoal | null;
  trainingPhase: TrainingPhase | null;
  seasonStart: string | null;
  seasonEnd: string | null;
  gameDays: Weekday[];
  timezone: string;
  onboarding: { nextStep: OnboardingStep | null; completedAt: string | null };
  notifications: ApiNotificationPrefs;
  /** Set while the account is scheduled for deletion. */
  deletion: { requestedAt: string; purgeAt: string } | null;
  program: {
    builtAt: string | null;
    rebuildRequested: boolean;
    currentBlock: 'foundation' | 'strength' | 'power' | 'deload' | 'retest';
    currentBlockWeek: number;
    currentCycle: number;
    hasCompletedFoundation: boolean;
    has3rm: boolean;
    streakCount: number;
    sessionsCompleted: number;
  };
}

export interface ApiNotificationPrefs {
  workout: boolean;
  /** "HH:mm" local time. */
  reminderTime: string;
  gameDay: boolean;
  calendar: boolean;
  threeRM: boolean;
}

export type EntitlementStatus = 'active' | 'grace' | 'cancelled' | 'none';
export type ApiPlan = 'monthly' | 'yearly';

/** Subscription state as the API knows it (RevenueCat webhook/sync, or an admin grant). */
export interface ApiEntitlement {
  status: EntitlementStatus;
  plan: ApiPlan | null;
  productId: string | null;
  store: string | null;
  periodType: string | null;
  expiresAt: string | null;
  willRenew: boolean;
  source: 'webhook' | 'sync' | 'admin';
}

export interface ApiBilling {
  entitlement: ApiEntitlement;
  premium: boolean;
  /** Whether the API refuses premium routes without a subscription. */
  premiumRequired: boolean;
}

export interface ApiInboxItem {
  id: string;
  kind: 'workout' | 'game_day' | 'calendar' | 'three_rm' | 'season' | 'account';
  title: string;
  body: string;
  data: Record<string, string>;
  at: string;
  read: boolean;
}

export interface Me {
  user: ApiUser;
  profile: ApiProfile | null;
  billing: ApiBilling;
}

export type ProfilePatch = Partial<{
  name: string;
  dateOfBirth: string;
  gender: 'male' | 'female';
  sports: string[];
  primarySport: string;
  activeSport: string;
  positions: Record<string, string>;
  heightIn: number;
  weightLb: number;
  units: 'imperial' | 'metric';
  environment: 'full' | 'home' | 'bodyweight';
  goal: ApiGoal;
  trainingPhase: TrainingPhase;
  seasonStart: string | null;
  seasonEnd: string | null;
  gameDays: Weekday[];
  timezone: string;
}>;

export interface ApiSport {
  id: string;
  name: string;
  status: 'live' | 'coming_soon';
  positions: string[];
  armCare: boolean;
  suggestedSeasons: { label: string; startMonth: number; endMonth: number }[];
}
