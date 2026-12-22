import { request } from './client';
import type { ApiBilling, ApiInboxItem, ApiNotificationPrefs, ApiProfile, ApiSport, Me, ProfilePatch } from './types';
import type { ApiFoodLogEntry, ApiFoodLogInput, ApiMyRecipe, ApiMyRecipeInput, FoodDetail, FoodSearch, NutritionGuide, RecipeDetail } from './nutritionTypes';
import type { ApiCustomMetric, ApiEvent, ApiEventInput, ApiMetricEntry, ProgressOverview, SkillPlanInput, SkillsOverview, ActiveSkillPlan } from './m3Types';
import type { ArmCareItem, Environment, FormVideo, Mutation, SwapOption, SyncResponse, UpcomingPack, WorkoutDay } from './workoutTypes';

/** One function per API route the app calls (backend/README.md lists them). */
export const api = {
  // Sign-up, sign-in, Google/Apple and password reset are Firebase Auth's (src/state/session.tsx).
  sports: () => request<ApiSport[]>('/v1/sports', { auth: false }),

  /** Emails the 6-digit code (or keeps the live one unless `resend`). */
  sendEmailCode: (resend = false) =>
    request<{ sent: boolean; email: string; expiresAt: string; resendInSeconds: number; testMode?: boolean }>('/v1/auth/email/code', { method: 'POST', body: { resend } }),
  verifyEmail: (code: string) => request<{ emailVerified: true }>('/v1/auth/email/verify', { method: 'POST', body: { code } }),

  me: () => request<Me>('/v1/me'),
  acceptConsents: () => request<ApiProfile>('/v1/me/consents', { method: 'POST', body: { terms: true, privacy: true } }),
  updateProfile: (patch: ProfilePatch) => request<ApiProfile>('/v1/me/profile', { method: 'PATCH', body: patch }),
  completeOnboarding: () => request<{ profile: ApiProfile; buildSteps: string[] }>('/v1/me/onboarding/complete', { method: 'POST' }),

  /** Settings → Notifications; only the switches sent change. */
  updateNotifications: (patch: Partial<ApiNotificationPrefs>) => request<ApiNotificationPrefs>('/v1/me/notifications', { method: 'PUT', body: patch }),
  registerDevice: (token: string, platform: 'ios' | 'android') => request<{ devices: number }>('/v1/me/devices', { method: 'POST', body: { token, platform } }),
  removeDevice: (token: string) => request<{ devices: number }>('/v1/me/devices', { method: 'DELETE', body: { token } }),
  /** Needs a sign-in within the last 5 minutes (403 `reauth_required` otherwise). */
  scheduleDeletion: () => request<{ requestedAt: string; purgeAt: string }>('/v1/me/deletion', { method: 'POST' }),
  cancelDeletion: () => request<void>('/v1/me/deletion', { method: 'DELETE' }),
  inbox: () => request<{ items: ApiInboxItem[]; unread: number }>('/v1/me/inbox'),
  markInboxRead: (ids: string[] | 'all') => request<{ updated: number }>('/v1/me/inbox/read', { method: 'POST', body: { ids } }),
  /** After a purchase or restore: the API asks RevenueCat and stores the result. */
  syncBilling: () => request<ApiBilling>('/v1/billing/sync', { method: 'POST' }),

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
  food: (id: number, unit: string | null) =>
    request<FoodDetail>(`/v1/nutrition/foods/${id}${unit ? `?unit=${encodeURIComponent(unit)}` : ''}`),
  /** A meal guide recipe in full (ingredients, steps, nutrition per serving). */
  recipe: (id: string) => request<RecipeDetail>(`/v1/nutrition/recipes/${encodeURIComponent(id)}`),
  /** The athlete's own recipes. */
  myRecipes: () => request<ApiMyRecipe[]>('/v1/nutrition/my-recipes'),
  putMyRecipe: (id: string, recipe: ApiMyRecipeInput) =>
    request<ApiMyRecipe>(`/v1/nutrition/my-recipes/${encodeURIComponent(id)}`, { method: 'PUT', body: recipe }),
  deleteMyRecipe: (id: string) => request<void>(`/v1/nutrition/my-recipes/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  /** What the athlete logged eating (the last 30 days). */
  foodLog: () => request<ApiFoodLogEntry[]>('/v1/nutrition/log'),
  putFoodLog: (id: string, entry: ApiFoodLogInput) => request<ApiFoodLogEntry>(`/v1/nutrition/log/${encodeURIComponent(id)}`, { method: 'PUT', body: entry }),
  deleteFoodLog: (id: string) => request<void>(`/v1/nutrition/log/${encodeURIComponent(id)}`, { method: 'DELETE' }),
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
