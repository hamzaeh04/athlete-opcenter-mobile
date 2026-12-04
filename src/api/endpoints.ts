import { request } from './client';
import type { TokenPair } from './tokens';
import type { ApiProfile, ApiSport, Me, ProfilePatch } from './types';
import type { FoodItem, FoodSearch, NutritionGuide } from './nutritionTypes';
import type { ApiCustomMetric, ApiEvent, ApiEventInput, ApiMetricEntry, ProgressOverview, SkillPlanInput, SkillsOverview, ActiveSkillPlan } from './m3Types';
import type { ArmCareItem, Environment, FormVideo, Mutation, SwapOption, SyncResponse, UpcomingPack, WorkoutDay } from './workoutTypes';

/** One function per API route the app calls (backend/README.md lists them). */
export const api = {
  signUp: (email: string, password: string) =>
    request<TokenPair>('/v1/auth/sign-up', { method: 'POST', body: { email, password }, auth: false }),
  signIn: (email: string, password: string) =>
    request<TokenPair>('/v1/auth/token', { method: 'POST', body: { email, password }, auth: false }),
  signInWithApple: (idToken: string) => request<TokenPair>('/v1/auth/apple', { method: 'POST', body: { idToken }, auth: false }),
  signInWithGoogle: (idToken: string) => request<TokenPair>('/v1/auth/google', { method: 'POST', body: { idToken }, auth: false }),
  forgotPassword: (email: string) => request<void>('/v1/auth/password/forgot', { method: 'POST', body: { email }, auth: false }),
  resetPassword: (token: string, password: string) =>
    request<{ reset: true }>('/v1/auth/password/reset', { method: 'POST', body: { token, password }, auth: false }),

  sports: () => request<ApiSport[]>('/v1/sports', { auth: false }),

  /** Emails the 6-digit code (or keeps the live one unless `resend`). */
  sendEmailCode: (resend = false) =>
    request<{ sent: boolean; email: string; expiresAt: string; resendInSeconds: number; testMode?: boolean }>('/v1/auth/email/code', { method: 'POST', body: { resend } }),
  verifyEmail: (code: string) => request<{ emailVerified: true }>('/v1/auth/email/verify', { method: 'POST', body: { code } }),

  me: () => request<Me>('/v1/me'),
  acceptConsents: () => request<ApiProfile>('/v1/me/consents', { method: 'POST', body: { terms: true, privacy: true } }),
  updateProfile: (patch: ProfilePatch) => request<ApiProfile>('/v1/me/profile', { method: 'PATCH', body: patch }),
  completeOnboarding: () => request<{ profile: ApiProfile; buildSteps: string[] }>('/v1/me/onboarding/complete', { method: 'POST' }),

  workoutToday: (environment?: Environment) => request<WorkoutDay>(`/v1/workouts/today${environment ? `?environment=${environment}` : ''}`),
  workoutDay: (date: string, environment?: Environment) =>
    request<WorkoutDay>(`/v1/workouts/${date}${environment ? `?environment=${environment}` : ''}`),
  upcoming: () => request<UpcomingPack>('/v1/workouts/upcoming'),
  /** `date`: a ★ lift in its 3RM test that day has one option. `limit`: how many (5 by default). */
  swaps: (exerciseId: string, environment: Environment, date: string, limit = 5) =>
    request<SwapOption[]>(`/v1/exercises/${encodeURIComponent(exerciseId)}/swaps?environment=${environment}&date=${date}&limit=${limit}`),
  missedHandled: (date: string) => request<void>(`/v1/workouts/missed/${date}/handled`, { method: 'POST' }),
  /** Today's targets and meals (Spoonacular recipes when the server has a key, built-in meals otherwise). */
  nutritionGuide: (date?: string) => request<NutritionGuide>(`/v1/nutrition/guide${date ? `?date=${date}` : ''}`),
  foodSearch: (query: string) => request<FoodSearch>(`/v1/nutrition/foods?query=${encodeURIComponent(query)}`),
  /** One food's macros for an amount (default 100 g). */
  food: (id: number, amount = 100) => request<FoodItem>(`/v1/nutrition/foods/${id}?amount=${amount}&unit=g`),
  exerciseVideo: (exerciseId: string, gender: 'male' | 'female') =>
    request<FormVideo>(`/v1/exercises/${encodeURIComponent(exerciseId)}/video?gender=${gender}`),
  armCare: (sport: string) => request<ArmCareItem[]>(`/v1/arm-care?sport=${encodeURIComponent(sport)}`),
  sync: (mutations: Mutation[]) => request<SyncResponse>('/v1/sync', { method: 'POST', body: { mutations } }),

  /** The athlete's own calendar (the last 90 days and everything ahead). */
  calendarEvents: () => request<ApiEvent[]>('/v1/calendar/events'),
  /** Adds or changes an event; the id is made on the phone, so a retry is the same event. */
  putEvent: (id: string, event: ApiEventInput) => request<ApiEvent>(`/v1/calendar/events/${encodeURIComponent(id)}`, { method: 'PUT', body: event }),
  deleteEvent: (id: string) => request<void>(`/v1/calendar/events/${encodeURIComponent(id)}`, { method: 'DELETE' }),

  /** Practice plans for the athlete's sport (their position's first) and the ones they're running. */
  skills: () => request<SkillsOverview>('/v1/skills'),
  /** Starts or changes a plan; its sessions are added to the calendar. Other plans keep running. */
  saveSkillPlan: (plan: SkillPlanInput) => request<{ plan: ActiveSkillPlan; added: number }>('/v1/skills/plan', { method: 'PUT', body: plan }),
  stopSkillPlan: (templateId: string) => request<void>(`/v1/skills/plan/${encodeURIComponent(templateId)}`, { method: 'DELETE' }),

  /** PRs, stats and history from finished workouts. */
  progress: () => request<ProgressOverview>('/v1/progress'),
  customMetrics: () => request<ApiCustomMetric[]>('/v1/progress/custom-metrics'),
  putCustomMetric: ({ id, ...metric }: ApiCustomMetric) => request<ApiCustomMetric>(`/v1/progress/custom-metrics/${encodeURIComponent(id)}`, { method: 'PUT', body: metric }),
  deleteCustomMetric: (id: string) => request<void>(`/v1/progress/custom-metrics/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  metrics: () => request<ApiMetricEntry[]>('/v1/progress/metrics'),
  putMetric: ({ id, ...entry }: ApiMetricEntry) => request<ApiMetricEntry>(`/v1/progress/metrics/${encodeURIComponent(id)}`, { method: 'PUT', body: entry }),
  deleteMetric: (id: string) => request<void>(`/v1/progress/metrics/${encodeURIComponent(id)}`, { method: 'DELETE' }),
};
