/** Calendar, Skills and Progress, as the API sends them (backend src/calendar, src/skills, src/progress). */

export type ApiEventType = 'game' | 'practice' | 'tournament' | 'skill';
export type ApiReminder = 'none' | '15m' | '30m' | '1h' | '1d';
export type ApiSportId = 'baseball' | 'softball' | 'soccer';

export interface ApiEventInput {
  type: ApiEventType;
  title: string;
  sport: ApiSportId;
  date: string;
  /** 24-hour "HH:mm". */
  start: string;
  end: string;
  reminder: ApiReminder;
  notes?: string | null;
}

export interface ApiEvent extends ApiEventInput {
  id: string;
  notes: string | null;
  /** The Skills plan that added it; `null` for the athlete's own events. */
  planId: string | null;
  /** A plan session the athlete changed (kept when the plan changes). */
  edited: boolean;
  updatedAt: string;
}

export interface SkillDrill {
  name: string;
  dose: string;
}

export interface SkillTemplate {
  id: string;
  sport: ApiSportId;
  position: string;
  name: string;
  focus: string;
  daysPerWeek: number;
  weeks: number;
  minutes: number;
  armCare: boolean;
  /** 0 = Sunday. */
  defaultDays: number[];
  drills: SkillDrill[];
}

export interface SkillPlanInput {
  templateId: string;
  days: number[];
  startDate: string;
  time: string;
  drills: SkillDrill[];
}

export interface ActiveSkillPlan extends SkillPlanInput {
  name: string;
  weeks: number;
  /** 0 before it starts; `weeks + 1` once it's over. */
  week: number;
  armCare: boolean;
}

export interface SkillsOverview {
  sport: ApiSportId | null;
  position: string | null;
  templates: SkillTemplate[];
  /** The plans running, most recently saved first. */
  plans?: ActiveSkillPlan[];
  /** The latest one only (a server from before several plans were allowed). */
  plan: ActiveSkillPlan | null;
}

export interface PersonalRecord {
  key: string;
  exerciseId: string;
  environment: 'full' | 'home' | 'bodyweight';
  name: string;
  star: boolean;
  weight: number;
  reps: number | null;
  date: string;
  previous: number | null;
  trend: 'up' | 'flat';
  sessions: number;
  /** Best set per month, last 6 months, oldest first. */
  monthly: (number | null)[];
  threeRm: { weight: number; date: string } | null;
  bodyweightRatio: number | null;
}

export interface RangeStats {
  workouts: number;
  counted: number;
  planned: number;
  consistency: number | null;
  volume: number;
}

export interface DayVolume {
  date: string;
  workouts: number;
  /** lb. */
  volume: number;
  /** Lifts whose 3RM was recorded that day. */
  threeRm: string[];
}

export interface ProgressOverview {
  today: string;
  prs: PersonalRecord[];
  /** The last 7 days, newest first (absent from older servers). */
  days?: DayVolume[];
  /** 3RMs recorded in the last 14 days. */
  recentThreeRm?: { exerciseId: string; name: string; weight: number; date: string }[];
  stats: { week: RangeStats; month: RangeStats; all: RangeStats; streakWeeks: number };
  history: {
    weekly: { weekOf: string; workouts: number }[];
    recent: { date: string; title: string; minutes: number; sets: number; volume: number; prs: number }[];
  };
  rankings: {
    threshold: number;
    count: number;
    group: { sport: string | null; gender: 'male' | 'female' | null; bracket: 'junior' | 'intermediate' | 'senior' | null; age: number | null };
  };
}

export type BuiltInMetricId = 'bat' | 'exit' | 'pitch' | 'throw' | 'dash60' | 'pop' | 'sprint30' | 'vertical' | 'broad';
/** A built-in metric, or one the athlete added ("cm-…"). */
export type MetricId = BuiltInMetricId | `cm-${string}`;

export const METRIC_UNITS = ['mph', 'km/h', 's', 'in', 'cm', 'ft', 'lb', 'kg', 'reps'] as const;
export type MetricUnit = (typeof METRIC_UNITS)[number];

export interface ApiCustomMetric {
  id: `cm-${string}`;
  name: string;
  unit: MetricUnit;
  lowerIsBetter: boolean;
}

export interface ApiMetricEntry {
  id: string;
  metric: MetricId;
  value: number;
  date: string;
  method: string | null;
}
