import { ViewColumn, ViewEntity } from 'typeorm';

/** Read-only view `time_entry_metrics` — the single source of entry metrics (see EntryMetricsView migration). */
@ViewEntity({ name: 'time_entry_metrics', synchronize: false })
export class TimeEntryMetrics {
  @ViewColumn({ name: 'entry_id' })
  entryId: string;

  @ViewColumn({ name: 'user_id' })
  userId: string;

  @ViewColumn({ name: 'clock_in' })
  clockIn: Date;

  @ViewColumn({ name: 'gross_minutes' })
  grossMinutes: number;

  @ViewColumn({ name: 'break_minutes' })
  breakMinutes: number;

  @ViewColumn({ name: 'worked_minutes' })
  workedMinutes: number;

  @ViewColumn({ name: 'planned_minutes' })
  plannedMinutes: number | null;

  @ViewColumn({ name: 'overtime_minutes' })
  overtimeMinutes: number;

  @ViewColumn({ name: 'late_minutes' })
  lateMinutes: number;

  @ViewColumn({ name: 'is_late' })
  isLate: boolean;

  @ViewColumn()
  unscheduled: boolean;
}
