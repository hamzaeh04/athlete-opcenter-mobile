import { createContext, ReactNode, useContext, useMemo, useState } from 'react';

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
  /** Set for sessions generated from a Skills practice plan. */
  planId?: string;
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

/** Sample month mirroring the Figma calendar, anchored on the current month so it looks live. */
function seed(): CalendarEvent[] {
  const now = new Date();
  const y = now.getFullYear();
  const m = now.getMonth();
  const day = (d: number) => dateKey(new Date(y, m, d));
  const today = now.getDate();
  const pattern: [number, EventType, string][] = [
    [1, 'skill', 'Pitcher Velocity Builder · Day 1'],
    [3, 'game', 'Game vs Hawks'],
    [6, 'practice', 'Team practice'],
    [8, 'practice', 'Team practice'],
    [10, 'tournament', 'Fall Classic'],
    [13, 'practice', 'Team practice'],
    [15, 'practice', 'Team practice'],
    [17, 'game', 'Game vs Tigers'],
    [20, 'skill', 'Pitcher Velocity Builder · Day 4'],
    [22, 'practice', 'Team practice'],
    [24, 'game', 'Game vs Eagles'],
    [27, 'practice', 'Team practice'],
    [29, 'practice', 'Team practice'],
    [31, 'tournament', 'Season Finale'],
  ];
  const lastDay = new Date(y, m + 1, 0).getDate();
  const events: CalendarEvent[] = pattern
    .filter(([d]) => d <= lastDay && d !== today)
    .map(([d, type, title], i) => ({
      id: `seed-${i}`,
      type,
      title,
      sport: 'baseball',
      date: day(d),
      start: type === 'game' ? '6:00 PM' : '4:00 PM',
      end: type === 'game' ? '8:30 PM' : '6:00 PM',
      reminder: '1 hour before',
      planId: type === 'skill' ? 'velocity' : undefined,
    }));
  events.push(
    { id: 'today-1', type: 'practice', title: 'Team practice', sport: 'baseball', date: day(today), start: '4:00 PM', end: '6:00 PM', reminder: '1 hour before' },
    {
      id: 'today-2',
      type: 'skill',
      title: 'Pitcher Velocity Builder · Day 3',
      sport: 'baseball',
      date: day(today),
      start: '6:30 PM',
      end: '7:15 PM',
      reminder: 'None',
      planId: 'velocity',
    },
  );
  return events;
}

type Ctx = {
  events: CalendarEvent[];
  upsert: (e: CalendarEvent) => void;
  remove: (id: string) => void;
  addMany: (es: CalendarEvent[]) => void;
};

const CalendarContext = createContext<Ctx | null>(null);

export function CalendarProvider({ children }: { children: ReactNode }) {
  const [events, setEvents] = useState(seed);
  const value = useMemo<Ctx>(
    () => ({
      events,
      upsert: (e) => setEvents((list) => (list.some((x) => x.id === e.id) ? list.map((x) => (x.id === e.id ? e : x)) : [...list, e])),
      remove: (id) => setEvents((list) => list.filter((x) => x.id !== id)),
      addMany: (es) => setEvents((list) => [...list, ...es]),
    }),
    [events],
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
