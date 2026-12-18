import { useState } from 'react'
import { useApproveEntry, useEntries, useUsers } from '../api/hooks'
import type { EntriesQuery, EntryStatus, Scheduled, TimeEntry } from '../api/types'
import { Badge } from '../components/Badge'
import { Button } from '../components/Button'
import { Field, Input, Select } from '../components/Form'
import { PageHeader } from '../components/PageHeader'
import { SegmentedControl } from '../components/SegmentedControl'
import { TableSkeleton } from '../components/Skeleton'
import { Table, TableMessage } from '../components/Table'
import { useToast } from '../components/useToast'
import { formatDuration, formatTime, formatWeekday } from '../lib/format'
import { oneOf, useUrlFilters, type UrlFilters } from '../lib/searchParams'
import { localParts, today } from '../lib/time'
import { CorrectionPanel } from './entries/CorrectionPanel'
import { EntryFlags } from './entries/EntryFlags'

const PAGE_SIZE = 10
const FILTER_KEYS = ['userId', 'status', 'scheduled', 'from', 'to', 'page'] as const
const STATUSES = ['pending', 'approved', 'corrected'] as const satisfies readonly EntryStatus[]
const SCHEDULED = ['scheduled', 'unscheduled'] as const satisfies readonly Scheduled[]

const STATUS_OPTIONS = [
  { value: '', label: 'All' },
  { value: 'pending', label: 'Pending' },
  { value: 'approved', label: 'Approved' },
  { value: 'corrected', label: 'Corrected' },
] as const

const SCHEDULED_OPTIONS = [
  { value: '', label: 'Any shift' },
  { value: 'scheduled', label: 'Scheduled' },
  { value: 'unscheduled', label: 'Unscheduled' },
] as const

const COLUMNS = 7

export function Entries() {
  const [filters, setFilters] = useUrlFilters(FILTER_KEYS)
  const [correcting, setCorrecting] = useState<TimeEntry | null>(null)
  const users = useUsers()

  const query: EntriesQuery = {
    page: Math.max(1, Number(filters.page) || 1),
    pageSize: PAGE_SIZE,
    userId: filters.userId,
    status: oneOf(filters.status, STATUSES),
    scheduled: oneOf(filters.scheduled, SCHEDULED),
    from: filters.from,
    to: filters.to,
  }
  const entries = useEntries(query)
  // Changing any filter goes back to the first page.
  const filter = (patch: UrlFilters<(typeof FILTER_KEYS)[number]>) => setFilters({ ...patch, page: undefined })

  return (
    <>
      <PageHeader title="Time entries" subtitle={entries.data ? `${entries.data.total} matching entries` : 'Loading…'} />

      <div className="flex flex-wrap items-end gap-3">
        <Field label="Employee">
          <Select className="min-w-45" value={query.userId ?? ''} onChange={(e) => filter({ userId: e.target.value })}>
            <option value="">All employees</option>
            {users.data?.map((user) => (
              <option key={user.id} value={user.id}>
                {user.name}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="From">
          <Input type="date" value={query.from ?? ''} max={query.to} onChange={(e) => filter({ from: e.target.value })} />
        </Field>
        <Field label="To">
          <Input type="date" value={query.to ?? ''} min={query.from} onChange={(e) => filter({ to: e.target.value })} />
        </Field>
        <SegmentedControl label="Status" options={STATUS_OPTIONS} value={query.status ?? ''} onChange={(status) => filter({ status })} />
        <SegmentedControl label="Shift" options={SCHEDULED_OPTIONS} value={query.scheduled ?? ''} onChange={(scheduled) => filter({ scheduled })} />
      </div>

      <div className="flex flex-wrap items-start gap-4">
        <div className="min-w-0 flex-[999_1_640px] overflow-hidden rounded-2xl border border-line bg-surface">
          <Table minWidth={780} caption="Time entries">
            <thead>
              <tr>
                <th scope="col">Employee</th>
                <th scope="col">Date</th>
                <th scope="col">In – out</th>
                <th scope="col">Break</th>
                <th scope="col">Worked</th>
                <th scope="col">Flags</th>
                <th scope="col" className="text-right">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody>
              {entries.isPending && <TableSkeleton columns={COLUMNS} />}
              {entries.isError && <TableMessage colSpan={COLUMNS}>{entries.error.message}</TableMessage>}
              {entries.data?.items.length === 0 && <TableMessage colSpan={COLUMNS}>No entries match these filters.</TableMessage>}
              {entries.data?.items.map((entry) => (
                <EntryRow
                  key={entry.id}
                  entry={entry}
                  isCorrecting={correcting?.id === entry.id}
                  onCorrect={() => setCorrecting(entry)}
                />
              ))}
            </tbody>
          </Table>
          {entries.data && entries.data.total > 0 && (
            <Pagination
              page={entries.data.page}
              pageSize={entries.data.pageSize}
              total={entries.data.total}
              totalPages={entries.data.totalPages}
              onPage={(page) => setFilters({ page: String(page) })}
            />
          )}
        </div>

        {correcting && <CorrectionPanel key={correcting.id} entry={correcting} onClose={() => setCorrecting(null)} />}
      </div>
    </>
  )
}

function EntryRow({ entry, isCorrecting, onCorrect }: { entry: TimeEntry; isCorrecting: boolean; onCorrect(): void }) {
  const approve = useApproveEntry()
  const toast = useToast()
  const { breakMinutes, workedMinutes } = entry.metrics
  const isOpenToday = localParts(entry.clockIn).day === today()
  // Entries are approved in order per employee; the API flags the ones still waiting on an earlier entry.
  const approveHint = !entry.clockOut
    ? 'A running entry cannot be approved'
    : entry.approvalBlocked
      ? `Approve ${entry.userName}'s earlier entries first`
      : undefined

  const onApprove = () =>
    approve.mutate(entry.id, {
      onSuccess: () => toast.show(`Entry approved · ${entry.userName}, ${formatWeekday(entry.clockIn)}`),
      onError: (error) => toast.show(error.message, 'error'),
    })

  return (
    <tr className={isCorrecting ? 'bg-primary-soft' : undefined}>
      <th scope="row">{entry.userName}</th>
      <td>{formatWeekday(entry.clockIn)}</td>
      <td className="num whitespace-nowrap">
        {formatTime(entry.clockIn)} –{' '}
        {entry.clockOut ? (
          formatTime(entry.clockOut)
        ) : isOpenToday ? (
          <span className="text-live-fg">now</span>
        ) : (
          <span className="text-danger-fg">missing</span>
        )}
      </td>
      <td className="num">{formatDuration(breakMinutes)}</td>
      <td className="num font-semibold">{entry.clockOut ? formatDuration(workedMinutes) : '—'}</td>
      <td>
        <EntryFlags entry={entry} />
      </td>
      <td>
        <div className="flex items-center justify-end gap-2">
          <Button size="sm" onClick={onCorrect} disabled={isCorrecting}>
            {isCorrecting ? 'Correcting…' : 'Correct'}
          </Button>
          {entry.status === 'approved' ? (
            <Badge tone="live">Approved</Badge>
          ) : (
            <>
              {entry.approvalBlocked && entry.clockOut && <span className="text-xs text-fg-muted">Earlier first</span>}
              <Button
                size="sm"
                variant="primary"
                onClick={onApprove}
                disabled={approveHint !== undefined || approve.isPending}
                title={approveHint}
              >
                {approve.isPending ? 'Approving…' : 'Approve'}
              </Button>
            </>
          )}
        </div>
      </td>
    </tr>
  )
}

interface PaginationProps {
  page: number
  pageSize: number
  total: number
  totalPages: number
  onPage(page: number): void
}

function Pagination({ page, pageSize, total, totalPages, onPage }: PaginationProps) {
  const first = (page - 1) * pageSize + 1
  const last = Math.min(page * pageSize, total)
  return (
    <nav aria-label="Pagination" className="flex items-center justify-between border-t border-line px-4 py-3 text-[13px] text-fg-muted">
      <span>
        Showing {first}–{last} of {total}
      </span>
      <div className="flex gap-2">
        <Button size="sm" disabled={page <= 1} onClick={() => onPage(page - 1)}>
          Previous
        </Button>
        <Button size="sm" disabled={page >= totalPages} onClick={() => onPage(page + 1)}>
          Next
        </Button>
      </div>
    </nav>
  )
}
