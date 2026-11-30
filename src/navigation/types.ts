import type { NavigatorScreenParams } from '@react-navigation/native';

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
};

export type RootStackParamList = {
  Login: undefined;
  SignUp: undefined;
  ForgotPassword: undefined;
  ResetPassword: { expired?: boolean } | undefined;

  Terms: undefined;
  SportSelect: undefined;
  PositionSelect: undefined;
  AthleteProfile: undefined;
  TrainingGoal: undefined;
  Season: undefined;
  ProgramBuild: undefined;

  Main: NavigatorScreenParams<MainTabParamList> | undefined;
  Workout: undefined;
  SwapExercise: { exerciseId: string };
  FormVideo: { exerciseId: string; name?: string };
  ThreeRMTest: undefined;
  GameDay: { dayAfterGame?: boolean } | undefined;
  WorkoutComplete: WorkoutSummaryParams;

  EventSheet: { id?: string; date?: string } | undefined;
  Skills: undefined;
  PracticePlan: { templateId: string };
  ArmCare: undefined;
  LogMetric: { metric?: string } | undefined;
  AddFood: undefined;

  Settings: undefined;
  EditProfile: undefined;
  Notifications: undefined;
  Subscription: undefined;
  Paywall: { plan?: 'annual' | 'monthly' } | undefined;
  DeleteAccount: undefined;
  DeletionScheduled: undefined;
};
