import { useExportCsv, useSummary, useUsers } from '../api/hooks'
import type { Period, SummaryQuery } from '../api/types'
import { Button } from '../components/Button'
import { Card } from '../components/Card'
import { Field, Input, Select } from '../components/Form'
import { DownloadIcon } from '../components/icons'
import { PageHeader } from '../components/PageHeader'
import { SegmentedControl } from '../components/SegmentedControl'
import { TableSkeleton } from '../components/Skeleton'
import { Table, TableMessage } from '../components/Table'
import { useToast } from '../components/useToast'
import { formatDayRange, formatDuration, formatPeriod } from '../lib/format'
import { oneOf, useUrlFilters } from '../lib/searchParams'

const FILTER_KEYS = ['period', 'from', 'to', 'userId'] as const
const PERIODS = ['day', 'week', 'month'] as const satisfies readonly Period[]
const PERIOD_OPTIONS = [
  { value: 'day', label: 'Day' },
  { value: 'week', label: 'Week' },
  { value: 'month', label: 'Month' },
] as const
const COLUMNS = 8

function saveFile(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const link = Object.assign(document.createElement('a'), { href: url, download: filename })
  link.click()
  URL.revokeObjectURL(url)
}

export function Reports() {
  const [filters, setFilters] = useUrlFilters(FILTER_KEYS)
  const users = useUsers()
  const exportCsv = useExportCsv()
  const toast = useToast()

  const period = oneOf(filters.period, PERIODS) ?? 'week'
  const query: SummaryQuery = {
    period,
    from: filters.from,
    to: filters.to,
    userId: filters.userId,
  }
  const summary = useSummary(query)
  // Without explicit dates the server picks a default range; show it in the inputs.
  const from = query.from ?? summary.data?.from ?? ''
  const to = query.to ?? summary.data?.to ?? ''

  const download = () =>
    exportCsv.mutate(query, {
      onSuccess: ({ blob, filename }) => {
        saveFile(blob, filename ?? `time-report-${period}.csv`)
        toast.show('Report exported as CSV')
      },
      onError: (error) => toast.show(error.message, 'error'),
    })

  return (
    <>
      <PageHeader
        title="Reports"
        subtitle={summary.data ? `Hours, overtime and late arrivals · ${formatDayRange(summary.data.from, summary.data.to)}` : 'Loading…'}
      />

      <Card
        title="Hours report"
        aside={
          <div className="flex flex-wrap items-end gap-2">
            <SegmentedControl label="Period" options={PERIOD_OPTIONS} value={period} onChange={(period) => setFilters({ period })} />
            <Button onClick={download} disabled={exportCsv.isPending}>
              <DownloadIcon size={16} />
              {exportCsv.isPending ? 'Exporting…' : 'Export CSV'}
            </Button>
          </div>
        }
      >
        <div className="flex flex-wrap items-end gap-3">
          <Field label="Employee">
            <Select className="min-w-45" value={query.userId ?? ''} onChange={(e) => setFilters({ userId: e.target.value })}>
              <option value="">All employees</option>
              {users.data?.map((user) => (
                <option key={user.id} value={user.id}>
                  {user.name}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="From">
            <Input type="date" value={from} max={to} onChange={(e) => setFilters({ from: e.target.value })} />
          </Field>
          <Field label="To">
            <Input type="date" value={to} min={from} onChange={(e) => setFilters({ to: e.target.value })} />
          </Field>
        </div>

        <Table minWidth={760} caption="Hours report">
          <thead>
            <tr>
              <th scope="col">Employee</th>
              <th scope="col">Period</th>
              <th scope="col" className="text-right">Entries</th>
              <th scope="col" className="text-right">Worked</th>
              <th scope="col" className="text-right">Planned</th>
              <th scope="col" className="text-right">Overtime</th>
              <th scope="col" className="text-right">Late arrivals</th>
              <th scope="col" className="text-right">Unscheduled</th>
            </tr>
          </thead>
          <tbody>
            {summary.isPending && <TableSkeleton columns={COLUMNS} />}
            {summary.isError && <TableMessage colSpan={COLUMNS}>{summary.error.message}</TableMessage>}
            {summary.data?.rows.length === 0 && <TableMessage colSpan={COLUMNS}>No tracked time in this range.</TableMessage>}
            {summary.data?.rows.map((row) => (
              <tr key={`${row.userId}-${row.periodStart}`}>
                <th scope="row">{row.userName}</th>
                <td className="whitespace-nowrap">{formatPeriod(summary.data.period, row.periodStart)}</td>
                <td className="num text-right">{row.entries}</td>
                <td className="num text-right">{formatDuration(row.workedMinutes)}</td>
                <td className="num text-right">{formatDuration(row.plannedMinutes)}</td>
                <td className={`num text-right ${row.overtimeMinutes > 0 ? 'font-semibold text-overtime' : ''}`}>{formatDuration(row.overtimeMinutes)}</td>
                <td className="num text-right">{row.lateArrivals}</td>
                <td className="num text-right">{row.unscheduledEntries}</td>
              </tr>
            ))}
          </tbody>
          {summary.data && summary.data.rows.length > 0 && (
            <tfoot>
              <tr>
                <th scope="row" colSpan={2}>
                  Total
                </th>
                <td className="num text-right">{summary.data.totals.entries}</td>
                <td className="num text-right">{formatDuration(summary.data.totals.workedMinutes)}</td>
                <td className="num text-right">{formatDuration(summary.data.totals.plannedMinutes)}</td>
                <td className="num text-right text-overtime">{formatDuration(summary.data.totals.overtimeMinutes)}</td>
                <td className="num text-right">{summary.data.totals.lateArrivals}</td>
                <td className="num text-right">{summary.data.totals.unscheduledEntries}</td>
              </tr>
            </tfoot>
          )}
        </Table>
      </Card>
    </>
  )
}
