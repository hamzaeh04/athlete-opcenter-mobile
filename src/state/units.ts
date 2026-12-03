/**
 * Conversions between what athletes type and what the API stores: heights in
 * inches, weights in pounds, dates as YYYY-MM-DD.
 */
export type Units = 'imperial' | 'metric';

const CM_PER_IN = 2.54;
const LB_PER_KG = 2.2046226;

export const HEIGHT_RANGE_IN = { min: 48, max: 84 };
export const WEIGHT_RANGE_LB = { min: 70, max: 300 };

const round1 = (n: number) => Math.round(n * 10) / 10;

/**
 * Inches from "5 ft 8 in", "5'8", "5 8", "68" (inches) or "173" (cm, metric).
 * `null` when the text isn't a height.
 */
export function parseHeight(text: string, units: Units): number | null {
  const t = text.trim().toLowerCase();
  if (!t) return null;
  if (units === 'metric') {
    const cm = Number.parseFloat(t.replace(',', '.'));
    return Number.isFinite(cm) && cm > 0 ? round1(cm / CM_PER_IN) : null;
  }
  const m = t.match(/^(\d+(?:\.\d+)?)\s*(?:ft|feet|foot|'|’)?\s*(?:(\d+(?:\.\d+)?)\s*(?:in|inches|"|”|''|’’)?)?$/);
  if (!m) return null;
  const first = Number(m[1]);
  const second = m[2] != null ? Number(m[2]) : null;
  if (second != null) return second < 12 ? round1(first * 12 + second) : null;
  // One number: feet when it's small ("5"), inches when it's a full height ("68").
  return round1(first <= 8 ? first * 12 : first);
}

export function formatHeight(inches: number, units: Units): string {
  if (units === 'metric') return `${Math.round(inches * CM_PER_IN)} cm`;
  const total = Math.round(inches);
  return `${Math.floor(total / 12)} ft ${total % 12} in`;
}

/** Pounds from "150", "150 lb" or "68 kg" (metric). */
export function parseWeight(text: string, units: Units): number | null {
  const value = Number.parseFloat(text.trim().replace(',', '.'));
  if (!Number.isFinite(value) || value <= 0) return null;
  return round1(units === 'metric' ? value * LB_PER_KG : value);
}

export function formatWeight(pounds: number, units: Units): string {
  return units === 'metric' ? `${Math.round(pounds / LB_PER_KG)} kg` : `${Math.round(pounds)} lb`;
}

/** "MM / DD / YYYY" (the date-of-birth field) → "YYYY-MM-DD", or null when incomplete. */
export function dobToIso(dob: string): string | null {
  const m = dob.match(/^(\d{2}) \/ (\d{2}) \/ (\d{4})$/);
  return m ? `${m[3]}-${m[1]}-${m[2]}` : null;
}

export function isoToDob(iso: string): string {
  const [y, m, d] = iso.split('-');
  return `${m} / ${d} / ${y}`;
}

/** A local Date → "YYYY-MM-DD" (a calendar day, not an instant). */
export function dateToIso(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function isoToDate(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d);
}

/** The device's IANA time zone, e.g. "America/Chicago". */
export function deviceTimeZone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  } catch {
    return 'UTC';
  }
}
