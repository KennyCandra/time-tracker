import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Shift integrity rules enforced by the database itself, so they hold for
 * concurrent admins and for any client that bypasses the API:
 *   - a shift is at most 16 h long
 *   - an employee's active (non-cancelled) shifts never overlap
 */
export class ShiftRules1765900100000 implements MigrationInterface {
  name = 'ShiftRules1765900100000';

  public async up(q: QueryRunner): Promise<void> {
    // Needed to combine `user_id with =` and a range `&&` in one GiST exclusion constraint.
    await q.query(`create extension if not exists btree_gist with schema extensions`);

    await q.query(`
      alter table public.shifts
        add constraint shifts_max_length
        check (planned_end - planned_start <= interval '16 hours')`);

    // '[)' = end-exclusive, so back-to-back shifts (17:00 end / 17:00 start) are allowed.
    await q.query(`
      alter table public.shifts
        add constraint shifts_no_overlap
        exclude using gist (
          user_id with =,
          tstzrange(planned_start, planned_end, '[)') with &&
        ) where (cancelled_at is null)`);
  }

  public async down(q: QueryRunner): Promise<void> {
    await q.query(`alter table public.shifts drop constraint if exists shifts_no_overlap`);
    await q.query(`alter table public.shifts drop constraint if exists shifts_max_length`);
  }
}
