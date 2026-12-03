/** The Exercise Library as the admin API returns it (backend/src/admin/exercises-admin.*). */
export interface ExerciseRow {
  id: string;
  name: string;
  kind: Kind;
  pattern: string | null;
  threeRm: boolean;
  source: 'v3' | 'v2';
  active: boolean;
  hasVideo: boolean;
  usedIn: string[];
}

export type Kind = 'weighted' | 'reps' | 'timed' | 'distance' | 'drill';
export interface Variant {
  name: string;
  source: 'v3' | 'v2' | 'drafted';
}

export interface Exercise {
  id: string;
  name: string;
  primaryMuscles: string | null;
  kind: Kind;
  equipment: string;
  pattern: string | null;
  difficulty: 'beginner' | 'intermediate' | 'advanced' | null;
  sports: 'all' | ('baseball' | 'softball' | 'soccer')[];
  gender: 'all' | 'female' | 'male';
  threeRm: boolean;
  regions: string[];
  environments: { full: Variant; home: Variant | null; bodyweight: Variant | null };
  under16: string | null;
  notes: string | null;
  cues: string[];
  musclewikiId: number | null;
  active: boolean;
  source: 'v3' | 'v2';
  editedByAdminAt?: string | null;
  history?: { at: string; adminEmail: string; action: string; changes: Record<string, { from: unknown; to: unknown }> }[];
}

export const KINDS: { value: Kind; label: string }[] = [
  { value: 'weighted', label: 'Weight × reps' },
  { value: 'reps', label: 'Reps' },
  { value: 'timed', label: 'Timed' },
  { value: 'distance', label: 'Distance' },
  { value: 'drill', label: 'Drill (tick)' },
];

export const PATTERNS = [
  'quad_dominant_bilateral',
  'quad_dominant_unilateral',
  'hip_hinge_bilateral',
  'hip_hinge_unilateral',
  'horizontal_press',
  'vertical_press',
  'horizontal_pull',
  'vertical_pull',
  'glute_hip',
  'hamstring_isolation',
  'bicep_isolation',
  'tricep_isolation',
  'rotational_power',
  'acl_prevention',
  'forearm_grip',
];

export const REGIONS = ['shoulder', 'elbow_wrist', 'low_back', 'hip_groin', 'knee', 'ankle_foot', 'neck'];
export const SPORTS = ['baseball', 'softball', 'soccer'] as const;

export const label = (value: string) => value.replace(/_/g, ' ').replace(/^\w/, (c) => c.toUpperCase());
