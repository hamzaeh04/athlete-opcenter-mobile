import { createContext, ReactNode, useContext, useMemo } from 'react';

import { api } from '../api/endpoints';
import type { ApiEvent, ApiEventInput, ApiReminder } from '../api/m3Types';
import { useSyncedList } from '../sync/syncedList';
import { useSession } from './session';

import { colors } from '../theme';
import type { SportId } from './onboarding';

export type EventType = 'game' | 'practice' | 'tournament' | 'skill';

export const EVENT_TYPES: Record<EventType, { label: string; color: string }> = {
  game: { label: 'Game', color: colors.danger },
  practice: { label: 'Practice', color: colors.practice },
  tournament: { label: 'Tournament', color: colors.warning },
  skill: { label: 'Skill Work', color: '#34a853' },
};

export const REMINDERS = ['None', '15 min before', '30 min before', '1 hour before', '1 day before'] as const;

export type CalendarEvent = {
  id: string;
  type: EventType;
  title: string;
  sport: SportId;
  date: string; // YYYY-MM-DD
  start: string; // "4:00 PM"
  end: string;
  reminder: (typeof REMINDERS)[number];
  notes?: string;
  /** Set for sessions generated from a Skills practice plan (its template id). */
  planId?: string;
  /** A plan session the athlete changed: kept when the plan changes. */
  edited?: boolean;
};

export function dateKey(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function parseKey(key: string) {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function formatTime(d: Date) {
  return d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
}

const REMINDER_TO_API: Record<CalendarEvent['reminder'], ApiReminder> = {
  None: 'none',
  '15 min before': '15m',
  '30 min before': '30m',
  '1 hour before': '1h',
  '1 day before': '1d',
};
const REMINDER_FROM_API = Object.fromEntries(Object.entries(REMINDER_TO_API).map(([label, id]) => [id, label])) as Record<
  ApiReminder,
  CalendarEvent['reminder']
>;

/** "4:00 PM" → "16:00" (the API's 24-hour time). */
export function to24(label: string): string {
  const m = label.match(/(\d+):(\d+)\s*(AM|PM)/i);
  if (!m) return '00:00';
  const h = (Number(m[1]) % 12) + (m[3].toUpperCase() === 'PM' ? 12 : 0);
  return `${String(h).padStart(2, '0')}:${m[2]}`;
}
/** "16:00" → "4:00 PM". */
export function to12(time: string): string {
  const [h, m] = time.split(':').map(Number);
  return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`;
}

const fromApi = (e: ApiEvent): CalendarEvent => ({
  id: e.id,
  type: e.type,
  title: e.title,
  sport: e.sport,
  date: e.date,
  start: to12(e.start),
  end: to12(e.end),
  reminder: REMINDER_FROM_API[e.reminder] ?? 'None',
  notes: e.notes ?? undefined,
  planId: e.planId ?? undefined,
  edited: e.edited,
});
const toApi = (e: CalendarEvent): ApiEventInput => ({
  type: e.type,
  title: e.title,
  sport: e.sport,
  date: e.date,
  start: to24(e.start),
  end: to24(e.end),
  reminder: REMINDER_TO_API[e.reminder] ?? 'none',
  notes: e.notes ?? null,
});

const byDateAndTime = (a: CalendarEvent, b: CalendarEvent) => a.date.localeCompare(b.date) || sortByStart(a, b);

type Ctx = {
  events: CalendarEvent[];
  /** The first load hasn't finished (nothing on the phone yet). */
  loading: boolean;
  /** Changes waiting for a connection. */
  pending: number;
  /** A change the server refused: its reason. */
  rejected: string | null;
  clearRejected: () => void;
  upsert: (e: CalendarEvent) => void;
  remove: (id: string) => void;
  /** Reloads from the server (e.g. after a Skills plan added sessions). */
  refresh: () => Promise<void>;
};

const CalendarContext = createContext<Ctx | null>(null);

/** The athlete's own calendar: saved to their account, usable offline. */
export function CalendarProvider({ children }: { children: ReactNode }) {
  const { me, status } = useSession();
  const ready = status === 'signedIn' && !!me?.profile && me.profile.onboarding.nextStep === null && !!me.user.emailVerified;
  const list = useSyncedList<CalendarEvent>({
    name: 'calendar',
    userId: me?.user.id ?? null,
    ready,
    fetchAll: async () => (await api.calendarEvents()).map(fromApi),
    put: (e) => api.putEvent(e.id, toApi(e)),
    remove: (id) => api.deleteEvent(id),
    sort: byDateAndTime,
  });
  const { items, loading, pending, rejected, clearRejected, upsert, remove, refresh } = list;
  const value = useMemo<Ctx>(
    () => ({ events: items, loading, pending, rejected, clearRejected, upsert, remove, refresh }),
    [items, loading, pending, rejected, clearRejected, upsert, remove, refresh],
  );
  return <CalendarContext.Provider value={value}>{children}</CalendarContext.Provider>;
}

export function useCalendar() {
  const ctx = useContext(CalendarContext);
  if (!ctx) throw new Error('useCalendar must be used inside CalendarProvider');
  return ctx;
}

export function sortByStart(a: CalendarEvent, b: CalendarEvent) {
  const toMin = (t: string) => {
    const m = t.match(/(\d+):(\d+)\s*(AM|PM)/i);
    if (!m) return 0;
    return ((Number(m[1]) % 12) + (m[3].toUpperCase() === 'PM' ? 12 : 0)) * 60 + Number(m[2]);
  };
  return toMin(a.start) - toMin(b.start);
}
