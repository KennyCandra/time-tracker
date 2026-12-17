import { z } from 'zod';
import { DateRangeQuery, DateString, fromBeforeTo } from '../../lib/schemas';

export const ShiftDto = z.object({
  id: z.uuid(),
  userId: z.uuid(),
  userName: z.string(),
  plannedStart: z.date(),
  plannedEnd: z.date(),
  location: z.string().nullable(),
  cancelledAt: z.date().nullable(),
});

export const MyShiftsQuery = DateRangeQuery.extend({
  includeCancelled: z.stringbool().default(false),
}).refine(...fromBeforeTo);

export const AllShiftsQuery = z.object({
  userId: z.uuid().optional(),
  /** Any day of the wanted week; defaults to the current week. */
  week: DateString.optional(),
});

/** Validity (end > start, ≤ 16 h, no overlap) is enforced by DB constraints — see ShiftRules migration. */
export const CreateShiftBody = z.object({
  userId: z.uuid(),
  plannedStart: z.coerce.date(),
  plannedEnd: z.coerce.date(),
  location: z.string().trim().max(120).nullish(),
});

export const UpdateShiftBody = z
  .object({
    plannedStart: z.coerce.date().optional(),
    plannedEnd: z.coerce.date().optional(),
    location: z.string().trim().max(120).nullish(),
    /** true cancels the shift, false restores it. */
    cancelled: z.boolean().optional(),
  })
  .refine((b) => Object.values(b).some((v) => v !== undefined), { message: 'Nothing to update' });

export type ShiftDto = z.infer<typeof ShiftDto>;
export type MyShiftsQuery = z.infer<typeof MyShiftsQuery>;
export type CreateShiftBody = z.infer<typeof CreateShiftBody>;
export type UpdateShiftBody = z.infer<typeof UpdateShiftBody>;
