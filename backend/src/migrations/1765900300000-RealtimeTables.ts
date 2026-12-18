import type { MigrationInterface, QueryRunner } from 'typeorm';

const TABLES = ['breaks', 'shifts'];

/**
 * Streams break and shift changes over Supabase Realtime, next to the time entries from Init.
 * Row-level security still decides who receives a change: admins get every row, employees their own.
 */
export class RealtimeTables1765900300000 implements MigrationInterface {
  public async up(q: QueryRunner): Promise<void> {
    for (const table of TABLES) {
      await q.query(`
        do $$ begin
          if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
            alter publication supabase_realtime add table public.${table};
          end if;
        end $$`);
    }
  }

  public async down(q: QueryRunner): Promise<void> {
    for (const table of TABLES) {
      await q.query(`
        do $$ begin
          if exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and tablename = '${table}') then
            alter publication supabase_realtime drop table public.${table};
          end if;
        end $$`);
    }
  }
}
