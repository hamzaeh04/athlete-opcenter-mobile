import { createContext, ReactNode, useContext, useMemo, useState } from 'react';

import type { IconComponent } from '../assets/icons';
import {
  SportBaseball,
  SportBaseballSm,
  SportSoftball,
  SportSoftballSm,
  SportSoccer,
  SportSoccerSm,
  SumBaseball,
  SumSoccer,
} from '../assets/icons';

export type SportId = 'baseball' | 'softball' | 'soccer';
export type Goal = 'muscle' | 'fat' | 'performance' | 'health';
export type Season = 'in' | 'off';
export type Gender = 'male' | 'female';
export type Units = 'imperial' | 'metric';

const DIAMOND = ['Pitcher', 'Catcher', 'Infield', 'Outfield', 'Utility'];

export const SPORTS: Record<
  SportId,
  { name: string; positions: string[]; icon: IconComponent; iconSm: IconComponent; iconSummary: IconComponent }
> = {
  baseball: { name: 'Baseball', positions: DIAMOND, icon: SportBaseball, iconSm: SportBaseballSm, iconSummary: SumBaseball },
  softball: { name: 'Softball', positions: DIAMOND, icon: SportSoftball, iconSm: SportSoftballSm, iconSummary: SportSoftballSm },
  soccer: {
    name: 'Soccer',
    positions: ['GK', 'Defender', 'Midfielder', 'Forward'],
    icon: SportSoccer,
    iconSm: SportSoccerSm,
    iconSummary: SumSoccer,
  },
};

export const SPORT_ORDER: SportId[] = ['baseball', 'softball', 'soccer'];

export const COMING_SOON = ['Golf', 'Football', 'Basketball', 'Tennis', 'Swimming', 'Volleyball', 'Track & Field', 'Lacrosse'];

export const GOAL_LABEL: Record<Goal, string> = {
  muscle: 'Gain Muscle',
  fat: 'Lose Fat',
  performance: 'Improve Performance',
  health: 'Stay Healthy',
};

export type OnboardingState = {
  acceptedTerms: boolean;
  acceptedPrivacy: boolean;
  sports: SportId[];
  positions: Partial<Record<SportId, string>>;
  name: string;
  dob: string; // MM / DD / YYYY
  gender: Gender;
  height: string;
  weight: string;
  units: Units;
  goal: Goal;
  season: Season;
};

const initial: OnboardingState = {
  acceptedTerms: false,
  acceptedPrivacy: false,
  sports: [],
  positions: {},
  name: '',
  dob: '',
  gender: 'female',
  height: '',
  weight: '',
  units: 'imperial',
  goal: 'performance',
  season: 'in',
};

type Ctx = { state: OnboardingState; update: (patch: Partial<OnboardingState>) => void };

const OnboardingContext = createContext<Ctx | null>(null);

export function OnboardingProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState(initial);
  const value = useMemo<Ctx>(() => ({ state, update: (patch) => setState((s) => ({ ...s, ...patch })) }), [state]);
  return <OnboardingContext.Provider value={value}>{children}</OnboardingContext.Provider>;
}

export function useOnboarding() {
  const ctx = useContext(OnboardingContext);
  if (!ctx) throw new Error('useOnboarding must be used inside OnboardingProvider');
  return ctx;
}

/** Parses "MM / DD / YYYY" and returns age in whole years, or null if incomplete/invalid. */
export function ageFromDob(dob: string, now = new Date()): number | null {
  const m = dob.match(/^(\d{2}) \/ (\d{2}) \/ (\d{4})$/);
  if (!m) return null;
  const [mm, dd, yyyy] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const birth = new Date(yyyy, mm - 1, dd);
  if (birth.getMonth() !== mm - 1 || birth.getDate() !== dd) return null;
  let age = now.getFullYear() - yyyy;
  if (now.getMonth() < mm - 1 || (now.getMonth() === mm - 1 && now.getDate() < dd)) age--;
  return age;
}

/** Formats raw digits into "MM / DD / YYYY" as the user types. */
export function formatDobInput(raw: string) {
  const d = raw.replace(/\D/g, '').slice(0, 8);
  const parts = [d.slice(0, 2), d.slice(2, 4), d.slice(4, 8)].filter(Boolean);
  return parts.join(' / ');
}
