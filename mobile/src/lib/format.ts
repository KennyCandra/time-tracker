/**
 * All date, time and duration formatting. Times are always shown in the company timezone,
 * whatever timezone the phone is set to. Local days are `YYYY-MM-DD` strings, the same format
 * the API uses for its `from` / `to` query parameters.
 */

export const TIME_ZONE = 'Africa/Cairo';
const LOCALE = 'en-GB';

/** A calendar day in the company timezone, e.g. `2026-12-17`. */
export type LocalDay = string;

export interface DayRange {
  from: LocalDay;
  to: LocalDay;
}

const dayParts = new Intl.DateTimeFormat('en-US', {
  timeZone: TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});
const time = new Intl.DateTimeFormat(LOCALE, { timeZone: TIME_ZONE, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
const hour = new Intl.DateTimeFormat(LOCALE, { timeZone: TIME_ZONE, hour: 'numeric', hourCycle: 'h23' });
const dayLong = new Intl.DateTimeFormat(LOCALE, { timeZone: TIME_ZONE, weekday: 'long', day: 'numeric', month: 'long' });
const dayShort = new Intl.DateTimeFormat(LOCALE, { timeZone: TIME_ZONE, weekday: 'short', day: 'numeric', month: 'short' });
const weekday = new Intl.DateTimeFormat(LOCALE, { timeZone: TIME_ZONE, weekday: 'short' });
const dayOfMonth = new Intl.DateTimeFormat(LOCALE, { timeZone: TIME_ZONE, day: 'numeric' });
// Local days are anchored at UTC midnight below, so they are formatted in UTC.
const dayMonth = new Intl.DateTimeFormat(LOCALE, { timeZone: 'UTC', day: 'numeric', month: 'short' });
const dayOnly = new Intl.DateTimeFormat(LOCALE, { timeZone: 'UTC', day: 'numeric' });

type DateInput = Date | string;
const toDate = (value: DateInput) => (typeof value === 'string' ? new Date(value) : value);

/* ---------- Local days and weeks ---------- */

export function toLocalDay(value: DateInput): LocalDay {
  const parts = Object.fromEntries(dayParts.formatToParts(toDate(value)).map((p) => [p.type, p.value]));
  return `${parts.year}-${parts.month}-${parts.day}`;
}

const dayToUtc = (day: LocalDay) => new Date(`${day}T00:00:00Z`);
const utcToDay = (date: Date): LocalDay => date.toISOString().slice(0, 10);

export function addDays(day: LocalDay, days: number): LocalDay {
  const date = dayToUtc(day);
  date.setUTCDate(date.getUTCDate() + days);
  return utcToDay(date);
}

/** The Sunday-to-Saturday week containing `now`, shifted by `offset` weeks. */
export function weekRange(offset = 0, now: Date = new Date()): DayRange {
  const today = toLocalDay(now);
  const from = addDays(today, offset * 7 - dayToUtc(today).getUTCDay());
  return { from, to: addDays(from, 6) };
}

/** "13 – 19 Dec", or "28 Dec – 3 Jan" across months. */
export function formatDayRange({ from, to }: DayRange): string {
  const start = dayToUtc(from);
  const end = dayToUtc(to);
  const sameMonth = start.getUTCMonth() === end.getUTCMonth();
  return `${(sameMonth ? dayOnly : dayMonth).format(start)} – ${dayMonth.format(end)}`;
}

/* ---------- Dates and times ---------- */

/** "09:00" */
export const formatTime = (value: DateInput) => time.format(toDate(value));

/** "09:00 – 17:00", or "09:00 – now" while still open. */
export const formatTimeRange = (start: DateInput, end: DateInput | null) =>
  `${formatTime(start)} – ${end ? formatTime(end) : 'now'}`;

/** "Wednesday, 16 December" */
export const formatDayLong = (value: DateInput) => dayLong.format(toDate(value));

/** "Tue, 15 Dec" */
export const formatDayShort = (value: DateInput) => dayShort.format(toDate(value));

/** "THU" */
export const formatWeekday = (value: DateInput) => weekday.format(toDate(value)).toUpperCase();

/** "17" */
export const formatDayOfMonth = (value: DateInput) => dayOfMonth.format(toDate(value));

export function greeting(now: Date = new Date()): string {
  const h = Number(hour.format(now));
  if (h < 12) return 'Good morning';
  if (h < 18) return 'Good afternoon';
  return 'Good evening';
}

/* ---------- Durations ---------- */

/** "7h 32m", "45m" */
export function formatDuration(minutes: number): string {
  const total = Math.round(minutes);
  const h = Math.floor(total / 60);
  const m = total % 60;
  if (h === 0) return `${m}m`;
  return `${h}h ${String(m).padStart(2, '0')}m`;
}

/** "8 h", "7.5 h" */
export function formatHours(minutes: number): string {
  return `${Number((minutes / 60).toFixed(1))} h`;
}

const pad = (n: number) => String(n).padStart(2, '0');

/** "05:12:48" */
export function formatClock(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  return `${pad(Math.floor(s / 3600))}:${pad(Math.floor(s / 60) % 60)}:${pad(s % 60)}`;
}

/** "12:05" (minutes and seconds) */
export function formatStopwatch(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  return `${pad(Math.floor(s / 60))}:${pad(s % 60)}`;
}

/** Initials for avatars: "Omar Hassan" → "OH". */
export function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('');
}

/** Length of a planned interval, in minutes. Used to label shifts, not to compute metrics. */
export const spanMinutes = (start: DateInput, end: DateInput) =>
  (toDate(end).getTime() - toDate(start).getTime()) / 60_000;
