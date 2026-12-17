import { z } from 'zod';

export const IdParams = z.object({ id: z.uuid() });

export const PaginationQuery = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});

/** Calendar day in the app timezone, e.g. `2026-12-16`. */
export const DateString = z.iso.date();

/** Optional inclusive day range; every list/report query uses this one shape. */
export const DateRangeQuery = z.object({
  from: DateString.optional(),
  to: DateString.optional(),
});

/** `.refine(...fromBeforeTo)` on any schema built on DateRangeQuery. */
export const fromBeforeTo: [(q: { from?: string; to?: string }) => boolean, { message: string; path: string[] }] = [
  (q) => !q.from || !q.to || q.from <= q.to,
  { message: '`from` must be on or before `to`', path: ['from'] },
];

export const ErrorResponse = z.object({
  statusCode: z.number(),
  error: z.string(),
  message: z.string(),
});

export function paginated<T extends z.ZodTypeAny>(item: T) {
  return z.object({
    items: z.array(item),
    page: z.number(),
    pageSize: z.number(),
    total: z.number(),
    totalPages: z.number(),
  });
}

export function pageMeta(page: number, pageSize: number, total: number) {
  return { page, pageSize, total, totalPages: Math.max(1, Math.ceil(total / pageSize)) };
}
