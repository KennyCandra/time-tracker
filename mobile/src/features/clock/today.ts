import type { TimeEntry } from '@/api/types';
import { formatTimeRange } from '@/lib/format';

export interface TodaySummary {
  /** Sum of the API's `workedMinutes` for today's finished entries. */
  closedMinutes: number;
  /** "09:03 – 14:16", "09:03 – now", or "—" before the first clock-in. */
  actualRange: string;
  /** The API's `lateMinutes` for the day's first entry. */
  lateMinutes: number;
  started: boolean;
}

/** Folds today's entries (newest first, as the API returns them) and the open entry into the clock card figures. */
export function summarizeToday(todayEntries: TimeEntry[], open: TimeEntry | null): TodaySummary {
  const closed = todayEntries.filter((item) => item.clockOut !== null);
  const first = closed.at(-1) ?? open;
  const last = closed[0];

  return {
    closedMinutes: closed.reduce((sum, item) => sum + item.metrics.workedMinutes, 0),
    actualRange: first ? formatTimeRange(first.clockIn, open ? null : (last?.clockOut ?? null)) : '—',
    lateMinutes: first?.metrics.lateMinutes ?? 0,
    started: first !== null,
  };
}
