import { z } from 'zod';
import { ENTRY_STATUSES } from '../../entities';
import { DateRangeQuery, fromBeforeTo, PaginationQuery, paginated } from '../../lib/schemas';
import { ShiftDto } from '../shifts/schemas';

export const BreakDto = z.object({
  id: z.uuid(),
  startAt: z.date(),
  endAt: z.date().nullable(),
});

/** Straight from the `time_entry_metrics` view. */
export const EntryMetricsDto = z.object({
  grossMinutes: z.number(),
  breakMinutes: z.number(),
  workedMinutes: z.number(),
  plannedMinutes: z.number().nullable(),
  overtimeMinutes: z.number(),
  lateMinutes: z.number(),
});

export const TimeEntryDto = z.object({
  id: z.uuid(),
  userId: z.uuid(),
  userName: z.string(),
  shift: ShiftDto.nullable(),
  clockIn: z.date(),
  clockOut: z.date().nullable(),
  status: z.enum(ENTRY_STATUSES),
  correctedBy: z.uuid().nullable(),
  correctionNote: z.string().nullable(),
  breaks: z.array(BreakDto),
  /** No planned shift was linked — admin forgot to plan, or extra work. */
  unscheduled: z.boolean(),
  /** True while an earlier finished entry of the same employee is unapproved: approve that one first. */
  approvalBlocked: z.boolean(),
  metrics: EntryMetricsDto,
});

export const BreakRuleDto = z.object({
  minWorkMinutes: z.number(),
  requiredBreakMinutes: z.number(),
});

export const BreakCheckDto = z.object({
  rule: BreakRuleDto.nullable(),
  met: z.boolean(),
  missingMinutes: z.number(),
  message: z.string().nullable(),
});

/** Everything the mobile Clock screen needs in one round trip. */
export const CurrentStateDto = z.object({
  serverTime: z.date(),
  entry: TimeEntryDto.nullable(),
  runningBreak: BreakDto.nullable(),
  todayShift: ShiftDto.nullable(),
  breakRules: z.array(BreakRuleDto),
  breakCheck: BreakCheckDto.nullable(),
});

export const ClockOutDto = z.object({
  entry: TimeEntryDto,
  breakCheck: BreakCheckDto,
});

export const MyEntriesQuery = PaginationQuery.extend(DateRangeQuery.shape).refine(...fromBeforeTo);

export const AllEntriesQuery = PaginationQuery.extend(DateRangeQuery.shape)
  .extend({
    userId: z.uuid().optional(),
    status: z.enum(ENTRY_STATUSES).optional(),
    scheduled: z.enum(['scheduled', 'unscheduled']).optional(),
  })
  .refine(...fromBeforeTo);

export const CorrectEntryBody = z
  .object({
    clockIn: z.coerce.date().optional(),
    clockOut: z.coerce.date().optional(),
    note: z.string().trim().min(3, 'A correction note is required').max(500),
  })
  .refine((b) => b.clockIn || b.clockOut, { message: 'Provide clockIn and/or clockOut' });

export const PaginatedEntries = paginated(TimeEntryDto);

export type TimeEntryDto = z.infer<typeof TimeEntryDto>;
export type BreakDto = z.infer<typeof BreakDto>;
export type CurrentStateDto = z.infer<typeof CurrentStateDto>;
export type MyEntriesQuery = z.infer<typeof MyEntriesQuery>;
export type AllEntriesQuery = z.infer<typeof AllEntriesQuery>;
export type CorrectEntryBody = z.infer<typeof CorrectEntryBody>;
