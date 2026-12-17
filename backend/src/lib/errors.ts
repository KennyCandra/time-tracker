import { STATUS_CODES } from 'node:http';

/** Domain error: thrown by services, rendered by the global error handler. */
export class AppError extends Error {
  constructor(
    public readonly statusCode: number,
    message: string,
  ) {
    super(message);
    this.name = 'AppError';
  }
}

export const badRequest = (message: string) => new AppError(400, message);
export const unauthorized = (message = 'Authentication required') => new AppError(401, message);
export const forbidden = (message = 'You do not have access to this resource') => new AppError(403, message);
export const notFound = (message = 'Resource not found') => new AppError(404, message);
export const conflict = (message: string) => new AppError(409, message);

/** Body shape every error response uses: `{ statusCode, error, message }`. */
export interface ErrorBody {
  statusCode: number;
  error: string;
  message: string;
}

export function errorBody(statusCode: number, message: string): ErrorBody {
  return { statusCode, error: STATUS_CODES[statusCode] ?? 'Error', message };
}

export const SHIFT_OVERLAP_MESSAGE = 'This shift overlaps another shift of the same employee';

/**
 * Database constraints are the single source of truth for data integrity.
 * This maps each one to the HTTP error clients see, so services never
 * re-check or catch them individually.
 */
const CONSTRAINT_ERRORS: Record<string, [status: number, message: string]> = {
  shifts_no_overlap: [409, SHIFT_OVERLAP_MESSAGE],
  shifts_max_length: [400, 'A shift can be at most 16 h'],
  shifts_valid_range: [400, 'plannedEnd must be after plannedStart'],
  time_entries_one_open_per_user: [409, 'You are already clocked in'],
  time_entries_valid_range: [400, 'clockOut must be after clockIn'],
  time_entries_correction_note: [400, 'A correction note is required'],
  breaks_one_running_per_entry: [409, 'A break is already running'],
  breaks_valid_range: [400, 'A break must end after it starts'],
};

/** unique (23505), exclusion (23P01), check (23514) violations. */
const CONSTRAINT_CODES = new Set(['23505', '23P01', '23514']);

export function pgConstraintError(err: unknown): AppError | null {
  if (typeof err !== 'object' || err === null) return null;
  const { code, constraint } = err as { code?: string; constraint?: string };
  if (!code || !CONSTRAINT_CODES.has(code) || !constraint) return null;
  const mapped = CONSTRAINT_ERRORS[constraint];
  return mapped ? new AppError(mapped[0], mapped[1]) : null;
}
