import { MigrationInterface, QueryRunner } from 'typeorm';

export class ShiftRules1765900100000 implements MigrationInterface {
  name = 'ShiftRules1765900100000';

  public async up(q: QueryRunner): Promise<void> {
    await q.query(`create extension if not exists btree_gist with schema extensions`);

    await q.query(`
      alter table public.shifts
        add constraint shifts_max_length
        check (planned_end - planned_start <= interval '16 hours')`);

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
