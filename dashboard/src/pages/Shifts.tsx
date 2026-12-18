import { useState } from 'react'
import { useCopyLastWeek, useEntries, useShiftWeek, useUsers } from '../api/hooks'
import type { Shift, TimeEntry, User } from '../api/types'
import { Button } from '../components/Button'
import { ChevronLeftIcon, ChevronRightIcon } from '../components/icons'
import { PageHeader } from '../components/PageHeader'
import { TableSkeleton } from '../components/Skeleton'
import { Table, TableMessage } from '../components/Table'
import { useToast } from '../components/useToast'
import { formatDayHeader, formatDayRange, formatDuration, formatTimeRange, firstName } from '../lib/format'
import { useUrlFilters } from '../lib/searchParams'
import { addDays, localParts, today, weekDays, weekStart } from '../lib/time'
import { CopyWeekDialog } from './shifts/CopyWeekDialog'
import { ShiftModal, type ShiftDraft } from './shifts/ShiftModal'

const FILTER_KEYS = ['week'] as const

/** Groups items by "userId|day" (Cairo local day) for the grid cells. */
function byUserAndDay<T extends { userId: string }>(items: readonly T[], instantOf: (item: T) => string) {
  const cells = new Map<string, T[]>()
  for (const item of items) {
    const key = `${item.userId}|${localParts(instantOf(item)).day}`
    cells.set(key, [...(cells.get(key) ?? []), item])
  }
  return (userId: string, day: string) => cells.get(`${userId}|${day}`) ?? []
}

export function Shifts() {
  const [filters, setFilters] = useUrlFilters(FILTER_KEYS)
  const week = weekStart(filters.week ?? today())
  const days = weekDays(week)
  const lastDay = addDays(week, 6)
  const [draft, setDraft] = useState<ShiftDraft | null>(null)
  const toast = useToast()

  const users = useUsers()
  const shiftWeek = useShiftWeek(week)
  const unscheduled = useEntries({ from: week, to: lastDay, scheduled: 'unscheduled', pageSize: 100 })
  const copyLastWeek = useCopyLastWeek()

  const employees = users.data?.filter((user) => user.role !== 'admin') ?? []
  const shiftsIn = byUserAndDay(shiftWeek.data?.shifts ?? [], (shift) => shift.plannedStart)
  const unscheduledIn = byUserAndDay(unscheduled.data?.items ?? [], (entry) => entry.clockIn)
  const currentDay = today()
  const isLoading = users.isPending || shiftWeek.isPending

  const goToWeek = (offset: number) => setFilters({ week: offset === 0 ? undefined : addDays(week, offset * 7) })
  const copy = () => copyLastWeek.mutate(week, { onError: (error) => toast.show(error.message, 'error') })

  return (
    <>
      <PageHeader
        title="Shifts"
        subtitle="Plan the week. Click a shift to edit or cancel it, or an empty day to add one."
        actions={
          <>
            <Button aria-label="Previous week" size="icon" onClick={() => goToWeek(-1)}>
              <ChevronLeftIcon size={16} />
            </Button>
            <button type="button" onClick={() => goToWeek(0)} title="Back to this week" className="px-1.5 text-sm font-semibold hover:text-primary">
              {formatDayRange(week, lastDay)}
            </button>
            <Button aria-label="Next week" size="icon" onClick={() => goToWeek(1)}>
              <ChevronRightIcon size={16} />
            </Button>
            <Button onClick={copy} disabled={copyLastWeek.isPending}>
              {copyLastWeek.isPending ? 'Copying…' : 'Copy last week'}
            </Button>
            <Button variant="primary" onClick={() => setDraft({ day: days.includes(currentDay) ? currentDay : week })}>
              + New shift
            </Button>
          </>
        }
      />

      <section className="overflow-hidden rounded-2xl border border-line bg-surface">
        <Table minWidth={900} caption={`Shifts for the week of ${formatDayRange(week, lastDay)}`}>
          <thead>
            <tr>
              <th scope="col" className="w-[16%]">
                Employee
              </th>
              {days.map((day) => (
                <th key={day} scope="col" className={`w-[12%] normal-case ${day === currentDay ? 'text-primary' : ''}`}>
                  {formatDayHeader(day)}
                  {day === currentDay && ' · today'}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {isLoading && <TableSkeleton columns={8} rows={5} rowClassName="h-11" />}
            {shiftWeek.isError && <TableMessage colSpan={8}>{shiftWeek.error.message}</TableMessage>}
            {!isLoading && employees.map((employee) => (
              <tr key={employee.id}>
                <th scope="row" className="align-top">
                  <EmployeeLabel employee={employee} />
                </th>
                {days.map((day) => (
                  <td key={day} className="border-l border-line/60 px-2 align-top">
                    <DayCell
                      employee={employee}
                      day={day}
                      shifts={shiftsIn(employee.id, day)}
                      unscheduled={unscheduledIn(employee.id, day)}
                      onEdit={(shift) => setDraft({ shift })}
                      onAdd={() => setDraft({ userId: employee.id, day })}
                    />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </Table>
      </section>

      {draft && <ShiftModal draft={draft} onClose={() => setDraft(null)} />}
      {copyLastWeek.data && <CopyWeekDialog result={copyLastWeek.data} onClose={() => copyLastWeek.reset()} />}
    </>
  )
}

function EmployeeLabel({ employee }: { employee: User }) {
  return (
    <div className="flex flex-col">
      <span className="font-semibold">{employee.name}</span>
      <span className="text-xs font-normal text-fg-muted">{employee.weeklyTargetHours} h target</span>
    </div>
  )
}

interface DayCellProps {
  employee: User
  day: string
  shifts: Shift[]
  unscheduled: TimeEntry[]
  onEdit(shift: Shift): void
  onAdd(): void
}

function DayCell({ employee, day, shifts, unscheduled, onEdit, onAdd }: DayCellProps) {
  return (
    <div className="flex flex-col gap-1.5">
      {shifts.map((shift) => (
        <button
          key={shift.id}
          type="button"
          onClick={() => onEdit(shift)}
          className={`rounded-lg px-2 py-1.5 text-left text-xs transition-shadow hover:ring-2 hover:ring-primary/40 ${
            shift.cancelledAt ? 'bg-subtle text-fg-muted' : 'bg-primary-soft text-primary-fg'
          }`}
        >
          <span className={`num block font-semibold ${shift.cancelledAt ? 'line-through' : ''}`}>
            {formatTimeRange(shift.plannedStart, shift.plannedEnd)}
          </span>
          {shift.cancelledAt ? 'Cancelled' : (shift.location ?? 'No location')}
        </button>
      ))}
      {unscheduled.map((entry) => (
        <div key={entry.id} className="rounded-lg border border-dashed border-unscheduled px-2 py-1.5 text-xs text-unscheduled-fg">
          <span className="block font-semibold">Worked {formatDuration(entry.metrics.workedMinutes)}</span>
          Unscheduled
        </div>
      ))}
      {shifts.length === 0 && unscheduled.length === 0 && (
        <button
          type="button"
          onClick={onAdd}
          aria-label={`Add shift for ${firstName(employee.name)} on ${formatDayHeader(day)}`}
          className="h-11 w-full rounded-lg border border-dashed border-line-strong text-lg text-fg-muted hover:border-primary hover:text-primary"
        >
          +
        </button>
      )}
    </div>
  )
}
