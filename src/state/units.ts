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

/**
 * The typed part of a field that adds its own unit. Backspace on the unit
 * ("150 l") leaves the same digits behind, so it takes the last one instead.
 */
function typedDigits(next: string, previous: string, clean: (text: string) => string): string {
  const typed = clean(next);
  return next.length < previous.length && typed === clean(previous) ? typed.slice(0, -1) : typed;
}

const onlyDigits = (text: string) => text.replace(/\D/g, '');

/**
 * The height field as it's typed, from digits alone: "5" → "5 ft",
 * "58" → "5 ft 8 in", "510" → "5 ft 10 in"; metric "173" → "173 cm".
 */
export function formatHeightInput(next: string, previous: string, units: Units): string {
  const digits = typedDigits(next, previous, onlyDigits);
  if (!digits) return '';
  if (units === 'metric') return `${digits.slice(0, 3)} cm`;
  const feet = digits[0];
  let inches = digits.slice(1, 3);
  // Only 10 and 11 are two-digit inches: any other extra digit is ignored.
  if (Number(inches) > 11) inches = inches[0];
  return inches ? `${feet} ft ${inches} in` : `${feet} ft`;
}

/** The weight field as it's typed: "150" → "150 lb", "68,5" → "68.5 kg". */
export function formatWeightInput(next: string, previous: string, units: Units): string {
  const clean = (text: string) => text.replace(/,/g, '.').replace(/[^\d.]/g, '');
  const m = typedDigits(next, previous, clean).match(/^(\d{1,3})\d*(\.\d?)?/);
  return m ? `${m[1]}${m[2] ?? ''} ${units === 'metric' ? 'kg' : 'lb'}` : '';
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

/**
 * What's wrong with a typed date of birth, as soon as it can be told (a month
 * over 12 after two digits), or `null` while it's still fine or unfinished.
 */
export function dobProblem(dob: string, now = new Date()): string | null {
  const digits = dob.replace(/\D/g, '');
  if (digits.length >= 2) {
    const month = Number(digits.slice(0, 2));
    if (month < 1 || month > 12) return 'Month must be 01–12. Enter it as MM / DD / YYYY.';
  }
  if (digits.length >= 4) {
    const month = Number(digits.slice(0, 2));
    const day = Number(digits.slice(2, 4));
    // 2000 is a leap year, so 29 February passes until the year is known.
    const most = new Date(2000, month, 0).getDate();
    if (day < 1 || day > most) return `That month has ${most} days. Enter the date as MM / DD / YYYY.`;
  }
  if (digits.length < 8) return null;
  const year = Number(digits.slice(4, 8));
  const birth = new Date(year, Number(digits.slice(0, 2)) - 1, Number(digits.slice(2, 4)));
  if (birth.getDate() !== Number(digits.slice(2, 4))) return `${year} isn’t a leap year: February has 28 days.`;
  if (birth > now || year < 1900) return 'Enter a real year of birth.';
  return null;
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
