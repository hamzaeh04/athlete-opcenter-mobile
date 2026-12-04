import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useState } from 'react';

import { api } from '../api/endpoints';
import type { ActiveSkillPlan, SkillPlanInput, SkillsOverview, SkillTemplate } from '../api/m3Types';
import { readJson, writeJson } from '../sync/storage';
import { useCalendar } from './calendar';
import { useSession } from './session';

export type { SkillTemplate };

type Ctx = {
  overview: SkillsOverview | null;
  loading: boolean;
  /** Couldn't reach the server (showing what's on the phone, if anything). */
  error: string | null;
  template: (id: string) => SkillTemplate | undefined;
  refresh: () => Promise<void>;
  /** The plans running now. */
  plans: ActiveSkillPlan[];
  /** Starts or changes a plan; the server adds its sessions to the calendar. Needs a connection. */
  save: (plan: SkillPlanInput) => Promise<number>;
  /** Stops one plan; its upcoming sessions are removed. */
  stop: (templateId: string) => Promise<void>;
};

const SkillsContext = createContext<Ctx | null>(null);
const KEY = 'skills.overview';

/** Practice plans for the athlete's sport and position (drafted content, for client approval), and their active plan. */
export function SkillsProvider({ children }: { children: ReactNode }) {
  const { me, status } = useSession();
  const calendar = useCalendar();
  const userId = me?.user.id ?? null;
  const ready = status === 'signedIn' && !!me?.profile && me.profile.onboarding.nextStep === null && !!me.user.emailVerified;
  const sport = me?.profile?.activeSport ?? null;
  const position = sport ? (me?.profile?.positions[sport] ?? null) : null;
  const [overview, setOverview] = useState<SkillsOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Another account: don't show the previous athlete's plans.
  const [shownFor, setShownFor] = useState(userId);
  if (shownFor !== userId) {
    setShownFor(userId);
    setOverview(null);
    setLoading(true);
  }

  const refresh = useCallback(async () => {
    if (!ready || !userId) return;
    try {
      const next = await api.skills();
      setOverview(next);
      setError(null);
      writeJson(`${KEY}.${userId}`, next).catch(() => undefined);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Couldn’t load your practice plans.');
    } finally {
      setLoading(false);
    }
  }, [ready, userId]);

  // Signed in (or the sport/position changed): what's on the phone first, then the server's.
  useEffect(() => {
    let active = true;
    if (!ready || !userId) return;
    readJson<SkillsOverview | null>(`${KEY}.${userId}`, null).then((saved) => {
      if (!active) return;
      if (saved) {
        setOverview(saved);
        setLoading(false);
      }
      refresh();
    });
    return () => {
      active = false;
    };
  }, [ready, userId, sport, position, refresh]);

  const { refresh: refreshCalendar } = calendar;
  const save = useCallback(
    async (plan: SkillPlanInput) => {
      const res = await api.saveSkillPlan(plan);
      await Promise.all([refresh(), refreshCalendar()]);
      return res.added;
    },
    [refresh, refreshCalendar],
  );
  const stop = useCallback(
    async (templateId: string) => {
      await api.stopSkillPlan(templateId);
      await Promise.all([refresh(), refreshCalendar()]);
    },
    [refresh, refreshCalendar],
  );

  const value = useMemo<Ctx>(
    () => ({
      overview,
      plans: overview?.plans ?? (overview?.plan ? [overview.plan] : []),
      loading,
      error,
      template: (id) => overview?.templates.find((t) => t.id === id),
      refresh,
      save,
      stop,
    }),
    [overview, loading, error, refresh, save, stop],
  );
  return <SkillsContext.Provider value={value}>{children}</SkillsContext.Provider>;
}

export function useSkills() {
  const ctx = useContext(SkillsContext);
  if (!ctx) throw new Error('useSkills must be used inside SkillsProvider');
  return ctx;
}
