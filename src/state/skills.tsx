import { createContext, ReactNode, useContext, useMemo, useState } from 'react';

export type Drill = { id: string; name: string; dose: string };

export type PlanTemplate = {
  id: string;
  name: string;
  drills: number;
  daysPerWeek: number;
  weeks: number;
  armCare: boolean;
  /** Sport + position key, e.g. "baseball:Pitcher". */
  for: string;
  defaultDrills: Drill[];
};

// Sample templates until the Skills library API is connected.
export const TEMPLATES: PlanTemplate[] = [
  {
    id: 'velocity',
    name: 'Pitcher Velocity Builder',
    drills: 6,
    daysPerWeek: 3,
    weeks: 4,
    armCare: true,
    for: 'baseball:Pitcher',
    defaultDrills: [
      { id: 'd1', name: 'Rocker Throws', dose: '3 × 10 reps' },
      { id: 'd2', name: 'Band Arm Prep', dose: '10 min' },
      { id: 'd3', name: 'Flat-Ground Pitches', dose: '4 × 6 throws' },
      { id: 'd4', name: 'Long Toss', dose: '15 min' },
      { id: 'd5', name: 'Med Ball Scoop Toss', dose: '3 × 8' },
      { id: 'd6', name: 'Towel Drill', dose: '2 × 10' },
    ],
  },
  {
    id: 'command',
    name: 'Command & Control',
    drills: 5,
    daysPerWeek: 2,
    weeks: 6,
    armCare: false,
    for: 'baseball:Pitcher',
    defaultDrills: [
      { id: 'c1', name: 'Target Bullpen', dose: '30 pitches' },
      { id: 'c2', name: 'Spot Drill', dose: '3 × 10' },
      { id: 'c3', name: 'One-Knee Throws', dose: '2 × 10' },
      { id: 'c4', name: 'Glove-Side Command', dose: '20 pitches' },
      { id: 'c5', name: 'Change-Up Feel', dose: '15 pitches' },
    ],
  },
  {
    id: 'fielding',
    name: 'Fielding for Pitchers',
    drills: 8,
    daysPerWeek: 4,
    weeks: 3,
    armCare: true,
    for: 'baseball:Pitcher',
    defaultDrills: [
      { id: 'f1', name: 'Comebackers', dose: '3 × 8' },
      { id: 'f2', name: 'Cover First', dose: '10 reps' },
      { id: 'f3', name: 'Bunt Defense', dose: '10 reps' },
      { id: 'f4', name: 'Pick-Off Moves', dose: '2 × 8' },
    ],
  },
  {
    id: 'midfield',
    name: 'Midfield Engine',
    drills: 6,
    daysPerWeek: 3,
    weeks: 4,
    armCare: false,
    for: 'soccer:Midfielder',
    defaultDrills: [
      { id: 'm1', name: 'Rondo 4v1', dose: '4 × 3 min' },
      { id: 'm2', name: 'Scanning Passes', dose: '3 × 2 min' },
      { id: 'm3', name: 'Box-to-Box Runs', dose: '6 reps' },
      { id: 'm4', name: 'First-Touch Turns', dose: '3 × 10' },
    ],
  },
  {
    id: 'firsttouch',
    name: 'First Touch Mastery',
    drills: 5,
    daysPerWeek: 2,
    weeks: 4,
    armCare: false,
    for: 'soccer:Midfielder',
    defaultDrills: [
      { id: 't1', name: 'Wall Passes', dose: '3 × 2 min' },
      { id: 't2', name: 'Aerial Control', dose: '3 × 10' },
      { id: 't3', name: 'Two-Touch Gates', dose: '10 min' },
    ],
  },
];

export type ActivePlan = {
  templateId: string;
  days: boolean[]; // Sun..Sat
  start: Date;
  time: Date;
  drills: Drill[];
  week: number;
};

type Ctx = {
  active: ActivePlan | null;
  draft: (templateId: string) => ActivePlan;
  activate: (plan: ActivePlan) => void;
};

const SkillsContext = createContext<Ctx | null>(null);

function defaultTime() {
  const d = new Date();
  d.setHours(16, 0, 0, 0);
  return d;
}

export function SkillsProvider({ children }: { children: ReactNode }) {
  const [active, setActive] = useState<ActivePlan | null>(() => ({
    templateId: 'velocity',
    days: [false, true, false, true, false, true, false],
    start: new Date(),
    time: defaultTime(),
    drills: TEMPLATES[0].defaultDrills,
    week: 1,
  }));

  const value = useMemo<Ctx>(
    () => ({
      active,
      draft: (templateId) => {
        if (active?.templateId === templateId) return active;
        const t = TEMPLATES.find((x) => x.id === templateId) ?? TEMPLATES[0];
        const days = [false, false, false, false, false, false, false];
        [1, 3, 5, 2].slice(0, t.daysPerWeek).forEach((d) => (days[d] = true));
        return { templateId, days, start: new Date(), time: defaultTime(), drills: t.defaultDrills, week: 1 };
      },
      activate: setActive,
    }),
    [active],
  );
  return <SkillsContext.Provider value={value}>{children}</SkillsContext.Provider>;
}

export function useSkills() {
  const ctx = useContext(SkillsContext);
  if (!ctx) throw new Error('useSkills must be used inside SkillsProvider');
  return ctx;
}
