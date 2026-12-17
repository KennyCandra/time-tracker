import { createHash } from 'node:crypto';
import type { DataSource } from 'typeorm';
import { env } from '../../config/env';
import { addDays, localDayBounds, todayInAppTz, WEEK_START_DOW, weekDays } from '../../lib/dates';
import { query } from '../../lib/db';
import { BUCKETS, supabaseAdmin } from '../../lib/supabase';
import type { KpiDto, Period, SummaryDto, SummaryQuery, SummaryRowDto } from './schemas';

const DEFAULT_RANGE_DAYS = 28;

/** First local day of each bucket; `d` is the entry's local calendar day. WEEK_START_DOW is a constant, not input. */
const BUCKET_SQL: Record<Period, string> = {
  day: 'd',
  week: `(d - ((extract(dow from d)::int - ${Number(WEEK_START_DOW)} + 7) % 7))`,
  month: "date_trunc('month', d)::date",
};

const EMPTY_TOTALS = { entries: 0, workedMinutes: 0, plannedMinutes: 0, overtimeMinutes: 0, lateArrivals: 0, unscheduledEntries: 0 };

export class ReportService {
  constructor(private readonly db: DataSource) {}

  async summary(q: SummaryQuery): Promise<SummaryDto> {
    const to = q.to ?? todayInAppTz();
    const from = q.from ?? addDays(to, -(DEFAULT_RANGE_DAYS - 1));
    const rows = await this.summaryRows(q.period, from, to, q.userId);

    const totals = rows.reduce(
      (t, r) => {
        for (const key of Object.keys(EMPTY_TOTALS) as Array<keyof typeof EMPTY_TOTALS>) t[key] += r[key];
        return t;
      },
      { ...EMPTY_TOTALS },
    );
    return { period: q.period, from, to, rows, totals };
  }

  /**
   * CSV of the summary. A copy is archived in the private `exports` bucket under
   * a content hash, so repeating the same GET stores nothing new (idempotent).
   */
  async exportCsv(q: SummaryQuery): Promise<{ filename: string; csv: string; storagePath: string }> {
    const report = await this.summary(q);
    const header = ['Employee', 'Period start', 'Entries', 'Worked (h)', 'Planned (h)', 'Overtime (h)', 'Late arrivals', 'Unscheduled'];
    const lines = report.rows.map((r) =>
      [
        r.userName,
        r.periodStart,
        r.entries,
        hours(r.workedMinutes),
        hours(r.plannedMinutes),
        hours(r.overtimeMinutes),
        r.lateArrivals,
        r.unscheduledEntries,
      ]
        .map(csvCell)
        .join(','),
    );
    const csv = [header.map(csvCell).join(','), ...lines].join('\r\n') + '\r\n';

    const filename = `time-report_${report.period}_${report.from}_${report.to}.csv`;
    const hash = createHash('sha256').update(csv).digest('hex').slice(0, 16);
    const storagePath = `reports/${hash}_${filename}`;
    const { error } = await supabaseAdmin.storage
      .from(BUCKETS.exports)
      .upload(storagePath, Buffer.from(csv, 'utf8'), { contentType: 'text/csv', upsert: true });
    if (error) throw new Error(`Export upload failed: ${error.message}`);

    return { filename, csv, storagePath };
  }

  async kpis(): Promise<KpiDto> {
    const today = todayInAppTz();
    const week = weekDays(today);
    const { start, end } = localDayBounds(today);

    const [clockedInNow, weekReport, lateArrivalsToday] = await Promise.all([
      query<KpiDto['clockedInNow'][number]>(
        this.db,
        `select e.id as "entryId", e.user_id as "userId", p.name as "userName", e.clock_in as "clockIn",
                exists (select 1 from breaks b where b.time_entry_id = e.id and b.end_at is null) as "onBreak"
           from time_entries e join profiles p on p.id = e.user_id
          where e.clock_out is null
          order by e.clock_in`,
      ),
      this.summary({ period: 'week', from: week.from, to: week.to }),
      query<KpiDto['lateArrivalsToday'][number]>(
        this.db,
        `select m.user_id as "userId", p.name as "userName", m.clock_in as "clockIn", m.late_minutes as "lateMinutes"
           from time_entry_metrics m join profiles p on p.id = m.user_id
          where m.is_late and m.clock_in >= $1 and m.clock_in < $2
          order by m.clock_in`,
        [start, end],
      ),
    ]);

    return {
      clockedInNow,
      week,
      hoursThisWeekMinutes: weekReport.totals.workedMinutes,
      overtimeThisWeekMinutes: weekReport.totals.overtimeMinutes,
      unscheduledThisWeek: weekReport.totals.unscheduledEntries,
      lateArrivalsToday,
    };
  }

  /** One row per employee and bucket, aggregated from `time_entry_metrics`. */
  private summaryRows(period: Period, from: string, to: string, userId?: string): Promise<SummaryRowDto[]> {
    const { start, end } = localDayBounds(from, to);
    return query<SummaryRowDto>(
      this.db,
      `with entries as (
         select m.*, (m.clock_in at time zone $3)::date as d
           from time_entry_metrics m
          where m.clock_in >= $1 and m.clock_in < $2
            and ($4::uuid is null or m.user_id = $4)
       )
       select p.id as "userId",
              p.name as "userName",
              (${BUCKET_SQL[period]})::text as "periodStart",
              count(*)::int as "entries",
              sum(m.worked_minutes)::int as "workedMinutes",
              coalesce(sum(m.planned_minutes), 0)::int as "plannedMinutes",
              sum(m.overtime_minutes)::int as "overtimeMinutes",
              (count(*) filter (where m.is_late))::int as "lateArrivals",
              (count(*) filter (where m.unscheduled))::int as "unscheduledEntries"
         from entries m
         join profiles p on p.id = m.user_id
        group by p.id, p.name, "periodStart"
        order by "periodStart", p.name`,
      [start, end, env.APP_TIMEZONE, userId ?? null],
    );
  }
}

function hours(minutes: number): string {
  return (minutes / 60).toFixed(2);
}

/** RFC 4180 quoting + neutralises spreadsheet formula injection (=, +, -, @). */
function csvCell(value: string | number): string {
  let s = String(value);
  if (typeof value === 'string' && /^[=+\-@]/.test(s)) s = `'${s}`;
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}
