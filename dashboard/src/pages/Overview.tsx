import { Link } from 'react-router-dom'
import { useKpis, useSummary } from '../api/hooks'
import type { Kpis } from '../api/types'
import { Avatar } from '../components/Avatar'
import { Badge } from '../components/Badge'
import { Card } from '../components/Card'
import { UnscheduledIcon } from '../components/icons'
import { KpiTile } from '../components/KpiTile'
import { LiveIndicator } from '../components/LiveIndicator'
import { PageHeader } from '../components/PageHeader'
import { formatDayRange, formatDuration, formatTime } from '../lib/format'
import { minutesBetween } from '../lib/time'
import { useNow } from '../lib/useNow'
import { ChartLegend, HoursChart } from './overview/HoursChart'
import { ChartSkeleton, OverviewSkeleton } from './overview/OverviewSkeleton'

export function Overview() {
  const kpis = useKpis()

  if (kpis.isPending) return <OverviewSkeleton />
  if (kpis.isError) return <PageHeader title="Overview" subtitle={kpis.error.message} />

  return <OverviewContent kpis={kpis.data} />
}

function OverviewContent({ kpis }: { kpis: Kpis }) {
  const { week, clockedInNow, lateArrivalsToday } = kpis
  const summary = useSummary({ period: 'day', from: week.from, to: week.to })
  const onBreak = clockedInNow.filter((person) => person.onBreak).length
  const firstLate = lateArrivalsToday[0]

  return (
    <>
      <PageHeader title="Overview" subtitle={`Week of ${formatDayRange(week.from, week.to)} · Africa/Cairo`} actions={<LiveIndicator />} />

      <section aria-label="Key figures" className="grid grid-cols-[repeat(auto-fit,minmax(210px,1fr))] gap-4">
        <KpiTile label="Clocked in now" value={clockedInNow.length} hint={`${onBreak} on break`} />
        <KpiTile
          label="Hours this week"
          value={formatDuration(kpis.hoursThisWeekMinutes)}
          hint={summary.data && `of ${formatDuration(summary.data.totals.plannedMinutes)} planned`}
        />
        <KpiTile label="Overtime this week" value={formatDuration(kpis.overtimeThisWeekMinutes)} highlight={kpis.overtimeThisWeekMinutes > 0} />
        <KpiTile
          label="Late arrivals today"
          value={lateArrivalsToday.length}
          hint={firstLate ? `${firstLate.userName} · ${formatDuration(firstLate.lateMinutes)}` : 'Everyone on time'}
        />
      </section>

      {kpis.unscheduledThisWeek > 0 && (
        <Link
          to={`/entries?scheduled=unscheduled&from=${week.from}&to=${week.to}`}
          className="flex items-center gap-3 rounded-[14px] border border-unscheduled/30 bg-unscheduled-soft px-[18px] py-3.5 text-sm text-unscheduled-fg hover:border-unscheduled/60"
        >
          <UnscheduledIcon size={20} className="shrink-0" />
          <span>
            <strong>
              {kpis.unscheduledThisWeek} unscheduled {kpis.unscheduledThisWeek === 1 ? 'entry' : 'entries'} this week
            </strong>{' '}
            — people worked without a planned shift. Review them in Time entries.
          </span>
          <span className="ml-auto font-semibold whitespace-nowrap">Review →</span>
        </Link>
      )}

      <div className="grid gap-4 xl:grid-cols-2">
        <LiveBoard people={clockedInNow} />
        <LateArrivals people={lateArrivalsToday} />
      </div>

      <Card title="Hours worked per day" aside={<ChartLegend />}>
        {summary.data ? <HoursChart weekFrom={week.from} rows={summary.data.rows} /> : <ChartSkeleton />}
      </Card>
    </>
  )
}

function LiveBoard({ people }: { people: Kpis['clockedInNow'] }) {
  const now = useNow(30_000)

  return (
    <Card title="Who's clocked in" aside={<span className="text-xs text-fg-muted">updates live</span>}>
      {people.length === 0 ? (
        <p className="text-sm text-fg-muted">Nobody is clocked in right now.</p>
      ) : (
        <ul className="flex flex-col divide-y divide-line/60">
          {people.map((person) => (
            <li key={person.entryId} className="flex items-center gap-3 py-2.5">
              <Avatar name={person.userName} />
              <div className="flex flex-1 flex-col">
                <span className="text-sm font-semibold">{person.userName}</span>
                <span className="text-xs text-fg-muted">since {formatTime(person.clockIn)}</span>
              </div>
              {person.onBreak && <Badge tone="overtime">On break</Badge>}
              <span className="num text-sm font-semibold" aria-label="Time since clock-in">
                {formatDuration(minutesBetween(person.clockIn, now))}
              </span>
            </li>
          ))}
        </ul>
      )}
    </Card>
  )
}

function LateArrivals({ people }: { people: Kpis['lateArrivalsToday'] }) {
  return (
    <Card title="Late arrivals today">
      {people.length === 0 ? (
        <p className="text-sm text-fg-muted">No late arrivals today.</p>
      ) : (
        <ul className="flex flex-col divide-y divide-line/60">
          {people.map((person) => (
            <li key={person.userId} className="flex items-center gap-3 py-2.5">
              <Avatar name={person.userName} className="bg-danger-soft text-danger-fg" />
              <div className="flex flex-1 flex-col">
                <span className="text-sm font-semibold">{person.userName}</span>
                <span className="text-xs text-fg-muted">clocked in at {formatTime(person.clockIn)}</span>
              </div>
              <Badge tone="danger">Late {formatDuration(person.lateMinutes)}</Badge>
            </li>
          ))}
        </ul>
      )}
    </Card>
  )
}
