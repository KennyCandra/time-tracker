import type { Summary } from '../../api/types'
import { formatDayHeader, formatDuration } from '../../lib/format'
import { today, weekDays } from '../../lib/time'

interface DayTotal {
  day: string
  workedMinutes: number
  overtimeMinutes: number
}

/** Adds up the server's per-employee daily rows into one bar per day. No metric is derived here. */
function totalsByDay(days: string[], rows: Summary['rows']): DayTotal[] {
  return days.map((day) =>
    rows
      .filter((row) => row.periodStart === day)
      .reduce((total, row) => ({
        day,
        workedMinutes: total.workedMinutes + row.workedMinutes,
        overtimeMinutes: total.overtimeMinutes + row.overtimeMinutes,
      }), { day, workedMinutes: 0, overtimeMinutes: 0 }),
  )
}

/** Stacked bars of hours worked per day this week: regular time in blue, overtime on top in orange. */
export function HoursChart({ weekFrom, rows }: { weekFrom: string; rows: Summary['rows'] }) {
  const totals = totalsByDay(weekDays(weekFrom), rows)
  const max = Math.max(60, ...totals.map((t) => t.workedMinutes))
  const current = today()
  const label = totals.map((t) => `${formatDayHeader(t.day)}: ${formatDuration(t.workedMinutes)}`).join(', ')

  return (
    <div className="flex flex-col gap-2">
      <div role="img" aria-label={`Hours worked per day. ${label}`} className="grid h-[220px] grid-cols-7 items-end gap-3.5 border-b border-line">
        {totals.map((t) => (
          <div
            key={t.day}
            title={`${formatDayHeader(t.day)} · ${formatDuration(t.workedMinutes)} worked · ${formatDuration(t.overtimeMinutes)} overtime`}
            className="flex h-full flex-col justify-end"
          >
            {t.workedMinutes === 0 ? (
              <div className="h-0.5 bg-line" />
            ) : (
              <div className="flex flex-col overflow-hidden rounded-t-md" style={{ height: `${(t.workedMinutes / max) * 100}%` }}>
                <div className="bg-overtime" style={{ flexGrow: t.overtimeMinutes }} />
                <div className={t.day === current ? 'bg-primary/45' : 'bg-primary'} style={{ flexGrow: t.workedMinutes - t.overtimeMinutes }} />
              </div>
            )}
          </div>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-3.5 text-center text-xs text-fg-muted">
        {totals.map((t) => (
          <span key={t.day} className={t.day === current ? 'font-bold text-fg' : ''}>
            {formatDayHeader(t.day)}
          </span>
        ))}
      </div>
    </div>
  )
}

export function ChartLegend() {
  return (
    <div className="flex gap-3.5 text-xs text-fg-muted">
      <span className="flex items-center gap-1.5">
        <span className="size-2.5 rounded-[3px] bg-primary" />
        Worked
      </span>
      <span className="flex items-center gap-1.5">
        <span className="size-2.5 rounded-[3px] bg-overtime" />
        Overtime
      </span>
    </div>
  )
}
