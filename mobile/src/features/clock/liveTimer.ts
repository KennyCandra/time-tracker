import { useEffect, useState } from 'react';

import type { TimeEntry } from '@/api/types';

/**
 * The current time on the server's clock, ticking every second while `ticking` is true. The offset
 * between the phone and the server is measured from `serverTime` at the moment the status was fetched.
 */
export function useServerNow(serverTime: string | undefined, fetchedAt: number, ticking: boolean): number {
  const [now, setNow] = useState(Date.now);

  useEffect(() => {
    if (!ticking) return;
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [ticking]);

  const offset = serverTime ? Date.parse(serverTime) - fetchedAt : 0;
  return now + offset;
}

/**
 * Seconds worked on an open entry, for the live timer only. Every stored figure (worked, break,
 * overtime, late) comes from the API's `metrics`; this just keeps the display ticking between fetches.
 */
export function liveWorkedSeconds(entry: TimeEntry, now: number): number {
  const breakMs = entry.breaks.reduce(
    (sum, item) => sum + ((item.endAt ? Date.parse(item.endAt) : now) - Date.parse(item.startAt)),
    0,
  );
  return Math.max(0, (now - Date.parse(entry.clockIn) - breakMs) / 1000);
}

/** Seconds since a running break started. */
export const elapsedSeconds = (since: string, now: number) => Math.max(0, (now - Date.parse(since)) / 1000);
