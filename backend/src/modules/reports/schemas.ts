import { z } from 'zod';
import { DateRangeQuery, fromBeforeTo } from '../../lib/schemas';

export const PERIODS = ['day', 'week', 'month'] as const;
export type Period = (typeof PERIODS)[number];

export const SummaryQuery = DateRangeQuery.extend({
  period: z.enum(PERIODS).default('week'),
  userId: z.uuid().optional(),
}).refine(...fromBeforeTo);

export const SummaryRowDto = z.object({
  userId: z.uuid(),
  userName: z.string(),
  /** First day of the bucket (day / Sunday-start week / month). */
  periodStart: z.string(),
  entries: z.number(),
  workedMinutes: z.number(),
  plannedMinutes: z.number(),
  overtimeMinutes: z.number(),
  lateArrivals: z.number(),
  /** Entries with no linked shift (overtime measured against the standard day). */
  unscheduledEntries: z.number(),
});

export const SummaryTotalsDto = SummaryRowDto.pick({
  entries: true,
  workedMinutes: true,
  plannedMinutes: true,
  overtimeMinutes: true,
  lateArrivals: true,
  unscheduledEntries: true,
});

export const SummaryDto = z.object({
  period: z.enum(PERIODS),
  from: z.string(),
  to: z.string(),
  rows: z.array(SummaryRowDto),
  totals: SummaryTotalsDto,
});

export const KpiDto = z.object({
  clockedInNow: z.array(
    z.object({
      entryId: z.uuid(),
      userId: z.uuid(),
      userName: z.string(),
      clockIn: z.date(),
      onBreak: z.boolean(),
    }),
  ),
  week: z.object({ from: z.string(), to: z.string() }),
  hoursThisWeekMinutes: z.number(),
  overtimeThisWeekMinutes: z.number(),
  unscheduledThisWeek: z.number(),
  lateArrivalsToday: z.array(
    z.object({ userId: z.uuid(), userName: z.string(), clockIn: z.date(), lateMinutes: z.number() }),
  ),
});

export type SummaryQuery = z.infer<typeof SummaryQuery>;
export type SummaryRowDto = z.infer<typeof SummaryRowDto>;
export type SummaryDto = z.infer<typeof SummaryDto>;
export type KpiDto = z.infer<typeof KpiDto>;
