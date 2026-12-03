import { createContext, ReactNode, useCallback, useContext, useMemo, useState } from 'react';

import type { ApiProfile, TrainingPhase, Weekday } from '../api/types';
import { deviceTimeZone, formatHeight, formatWeight, isoToDob, type Units } from './units';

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
/** Library v3's goals: they select the sets, reps, rest and tempo of every workout. */
export type Goal = 'gain_muscle' | 'get_lean' | 'get_stronger' | 'improve_speed' | 'more_flexibility';
export type Season = TrainingPhase;
export type Gender = 'male' | 'female';
export type { Units, Weekday };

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
  gain_muscle: 'Gain Muscle',
  get_lean: 'Get Lean',
  get_stronger: 'Get Stronger',
  improve_speed: 'Improve Speed',
  more_flexibility: 'More Flexibility',
};

export const SEASON_LABEL: Record<Season, string> = {
  off_season: 'Off-season',
  pre_season: 'Pre-season',
  in_season: 'In-season',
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
  /** YYYY-MM-DD; required in pre-season and in-season. */
  seasonStart: string | null;
  /** YYYY-MM-DD; required in-season. */
  seasonEnd: string | null;
  /** Weekly game days, up to 3 (in-season scheduling). */
  gameDays: Weekday[];
  timezone: string;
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
  goal: 'get_stronger',
  season: 'off_season',
  seasonStart: null,
  seasonEnd: null,
  gameDays: [],
  timezone: deviceTimeZone(),
};

type Ctx = {
  state: OnboardingState;
  update: (patch: Partial<OnboardingState>) => void;
  /** Replaces the draft with the profile the API holds (sign-in, app start). */
  hydrate: (profile: ApiProfile) => void;
  reset: () => void;
};

const OnboardingContext = createContext<Ctx | null>(null);

const isSportId = (id: string): id is SportId => id in SPORTS;

/** The API's profile as the screens' draft: text fields formatted in the athlete's units. */
export function profileToState(profile: ApiProfile, current: OnboardingState = initial): OnboardingState {
  const units = profile.units ?? current.units;
  const sports = profile.sports.filter(isSportId);
  // Consent lives on the server: accepted unless it's asking for the Terms step.
  const consented = profile.onboarding.nextStep !== 'terms';
  return {
    acceptedTerms: consented,
    acceptedPrivacy: consented,
    sports,
    positions: Object.fromEntries(Object.entries(profile.positions).filter(([id]) => isSportId(id))) as Partial<Record<SportId, string>>,
    name: profile.name ?? '',
    dob: profile.dateOfBirth ? isoToDob(profile.dateOfBirth) : '',
    gender: profile.gender ?? current.gender,
    height: profile.heightIn != null ? formatHeight(profile.heightIn, units) : '',
    weight: profile.weightLb != null ? formatWeight(profile.weightLb, units) : '',
    units,
    goal: profile.goal ?? current.goal,
    season: profile.trainingPhase ?? current.season,
    seasonStart: profile.seasonStart,
    seasonEnd: profile.seasonEnd,
    gameDays: profile.gameDays,
    timezone: profile.timezone || current.timezone,
  };
}

export function OnboardingProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState(initial);
  const update = useCallback((patch: Partial<OnboardingState>) => setState((s) => ({ ...s, ...patch })), []);
  const hydrate = useCallback((profile: ApiProfile) => setState((s) => profileToState(profile, s)), []);
  const reset = useCallback(() => setState({ ...initial, timezone: deviceTimeZone() }), []);
  const value = useMemo<Ctx>(() => ({ state, update, hydrate, reset }), [state, update, hydrate, reset]);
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
