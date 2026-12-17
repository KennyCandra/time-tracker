import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * The ONE definition of per-entry time metrics. Lists, KPIs and reports all
 * read this view, so their numbers always agree.
 *
 * - Minutes are whole minutes per entry (floor); reports sum these integers.
 * - Breaks are clipped to the entry; running entries/breaks count up to now().
 * - Late: clock-in more than 5 min (exact seconds) after the planned start.
 * - Overtime: worked beyond the shift length, or — unscheduled work — beyond
 *   the employee's standard day (weekly target ÷ 5 work days).
 *
 * security_invoker: callers' RLS on the base tables still applies.
 */
export class EntryMetricsView1765900200000 implements MigrationInterface {
  name = 'EntryMetricsView1765900200000';

  public async up(q: QueryRunner): Promise<void> {
    await q.query(`
      create view public.time_entry_metrics with (security_invoker = true) as
      with base as (
        select e.id as entry_id,
               e.user_id,
               e.clock_in,
               coalesce(e.clock_out, now()) as end_at,
               s.planned_start,
               s.planned_end,
               p.weekly_target_hours
          from public.time_entries e
          join public.profiles p on p.id = e.user_id
          left join public.shifts s on s.id = e.shift_id
      ),
      seconds as (
        select b.*,
               extract(epoch from (b.end_at - b.clock_in)) as gross_s,
               coalesce((
                 select sum(greatest(0, extract(epoch from (
                          least(coalesce(br.end_at, b.end_at), b.end_at) - greatest(br.start_at, b.clock_in)
                        ))))
                   from public.breaks br
                  where br.time_entry_id = b.entry_id
               ), 0) as break_s
          from base b
      ),
      minutes as (
        select entry_id, user_id, clock_in, planned_start, weekly_target_hours,
               floor(gross_s / 60)::int as gross_minutes,
               floor(least(break_s, gross_s) / 60)::int as break_minutes,
               floor(extract(epoch from (planned_end - planned_start)) / 60)::int as planned_minutes
          from seconds
      )
      select entry_id,
             user_id,
             clock_in,
             gross_minutes,
             break_minutes,
             gross_minutes - break_minutes as worked_minutes,
             planned_minutes,
             greatest(0, gross_minutes - break_minutes
                         - coalesce(planned_minutes, floor(weekly_target_hours * 60 / 5)::int)) as overtime_minutes,
             coalesce(clock_in > planned_start + interval '5 minutes', false) as is_late,
             case when clock_in > planned_start + interval '5 minutes'
                  then floor(extract(epoch from (clock_in - planned_start)) / 60)::int
                  else 0 end as late_minutes,
             planned_start is null as unscheduled
        from minutes`);
    await q.query(`grant select on public.time_entry_metrics to authenticated`);
  }

  public async down(q: QueryRunner): Promise<void> {
    await q.query(`drop view if exists public.time_entry_metrics`);
  }
}
