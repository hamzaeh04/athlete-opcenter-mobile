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

export interface Me {
  user: ApiUser;
  profile: ApiProfile | null;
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
