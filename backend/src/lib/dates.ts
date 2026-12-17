import { env } from '../config/env';

/**
 * The one date convention: calendar days are `YYYY-MM-DD` in the app timezone
 * (Africa/Cairo); queries filter on UTC instants with half-open bounds
 * `col >= start and col < end`, which keeps the timestamp indexes usable.
 */

const DAY_MS = 86_400_000;

/** Work week starts on Sunday (Egypt). Also passed to the report SQL. */
export const WEEK_START_DOW = 0;

export function todayInAppTz(now: Date = new Date()): string {
  // en-CA formats as YYYY-MM-DD.
  return new Intl.DateTimeFormat('en-CA', { timeZone: env.APP_TIMEZONE }).format(now);
}

export function addDays(day: string, days: number): string {
  return new Date(Date.parse(`${day}T00:00:00Z`) + days * DAY_MS).toISOString().slice(0, 10);
}

export function dayOfWeek(day: string): number {
  return new Date(`${day}T00:00:00Z`).getUTCDay();
}

/** `2026-12-16` + `09:00` in the app timezone → UTC instant (handles DST). */
export function localTime(day: string, hhmm: string): Date {
  const naiveUtc = new Date(`${day}T${hhmm}:00Z`);
  const offset = new Intl.DateTimeFormat('en-US', { timeZone: env.APP_TIMEZONE, timeZoneName: 'longOffset' })
    .formatToParts(naiveUtc)
    .find((p) => p.type === 'timeZoneName')?.value; // "GMT+02:00"
  const m = offset?.match(/GMT([+-])(\d{2}):(\d{2})/);
  const offsetMin = m ? (m[1] === '-' ? -1 : 1) * (Number(m[2]) * 60 + Number(m[3])) : 0;
  return new Date(naiveUtc.getTime() - offsetMin * 60_000);
}

/** UTC bounds covering local days `from`..`to` inclusive: `[start, end)`. */
export function localDayBounds(from: string, to: string = from): { start: Date; end: Date } {
  return { start: localTime(from, '00:00'), end: localTime(addDays(to, 1), '00:00') };
}

/** First and last local day of the week containing `day`. */
export function weekDays(day: string): { from: string; to: string } {
  const from = addDays(day, -((dayOfWeek(day) - WEEK_START_DOW + 7) % 7));
  return { from, to: addDays(from, 6) };
}

/** "09:00" in the app timezone — for user-facing messages. */
export const formatLocalTime = (d: Date) =>
  new Intl.DateTimeFormat('en-GB', { timeZone: env.APP_TIMEZONE, hour: '2-digit', minute: '2-digit' }).format(d);

/** "Thu 17 Dec" in the app timezone — for user-facing messages. */
export const formatLocalDay = (d: Date) =>
  new Intl.DateTimeFormat('en-GB', { timeZone: env.APP_TIMEZONE, weekday: 'short', day: 'numeric', month: 'short' }).format(d);
