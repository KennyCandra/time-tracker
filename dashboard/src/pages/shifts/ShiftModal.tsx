import { useState, type FormEvent } from 'react'
import { useCreateShift, useUpdateShift, useUsers } from '../../api/hooks'
import type { Shift } from '../../api/types'
import { Button } from '../../components/Button'
import { Field, FormError, Input, Select } from '../../components/Form'
import { Modal } from '../../components/Modal'
import { useToast } from '../../components/useToast'
import { formatDay } from '../../lib/format'
import { addDays, localParts, toZonedIso } from '../../lib/time'

export type ShiftDraft = { shift: Shift } | { userId?: string; day: string }

const DEFAULT_START = '09:00'
const DEFAULT_END = '17:00'

/** Create, edit, cancel or restore a shift. API validation and overlap errors are shown verbatim. */
export function ShiftModal({ draft, onClose }: { draft: ShiftDraft; onClose(): void }) {
  const existing = 'shift' in draft ? draft.shift : null
  const users = useUsers()
  const create = useCreateShift()
  const update = useUpdateShift()
  const toast = useToast()

  const [userId, setUserId] = useState(existing?.userId ?? ('userId' in draft ? draft.userId : undefined) ?? '')
  const [day, setDay] = useState(existing ? localParts(existing.plannedStart).day : 'day' in draft ? draft.day : '')
  const [start, setStart] = useState(existing ? localParts(existing.plannedStart).time : DEFAULT_START)
  const [end, setEnd] = useState(existing ? localParts(existing.plannedEnd).time : DEFAULT_END)
  const [location, setLocation] = useState(existing?.location ?? '')

  // An end time at or before the start means the shift runs past midnight.
  const overnight = end <= start
  const error = create.error ?? update.error
  const pending = create.isPending || update.isPending

  const done = (message: string) => () => {
    toast.show(message)
    onClose()
  }

  const submit = (event: FormEvent) => {
    event.preventDefault()
    const times = {
      plannedStart: toZonedIso(day, start),
      plannedEnd: toZonedIso(overnight ? addDays(day, 1) : day, end),
      location: location.trim() || null,
    }
    if (existing) update.mutate({ id: existing.id, ...times }, { onSuccess: done('Shift updated') })
    else create.mutate({ userId, ...times }, { onSuccess: done('Shift created') })
  }

  const toggleCancelled = (shift: Shift) => {
    const cancelled = !shift.cancelledAt
    update.mutate({ id: shift.id, cancelled }, { onSuccess: done(cancelled ? 'Shift cancelled' : 'Shift restored') })
  }

  return (
    <Modal
      title={existing ? 'Edit shift' : 'New shift'}
      description={existing ? `${existing.userName} · ${formatDay(day)}${existing.cancelledAt ? ' · cancelled' : ''}` : 'Times are in Africa/Cairo.'}
      onClose={onClose}
    >
      <form onSubmit={submit} className="flex flex-col gap-4">
        <Field label="Employee">
          <Select required disabled={Boolean(existing)} value={userId} onChange={(e) => setUserId(e.target.value)}>
            <option value="" disabled>
              Choose an employee
            </option>
            {users.data?.map((user) => (
              <option key={user.id} value={user.id}>
                {user.name}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Date">
          <Input type="date" required value={day} onChange={(e) => setDay(e.target.value)} />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Start">
            <Input type="time" required className="num" value={start} onChange={(e) => setStart(e.target.value)} />
          </Field>
          <Field label="End" hint={overnight ? 'Ends the next day' : undefined}>
            <Input type="time" required className="num" value={end} onChange={(e) => setEnd(e.target.value)} />
          </Field>
        </div>
        <Field label="Location (optional)">
          <Input value={location} maxLength={120} placeholder="e.g. Cairo HQ" onChange={(e) => setLocation(e.target.value)} />
        </Field>

        {error && <FormError>{error.message}</FormError>}

        <div className="flex flex-wrap justify-between gap-2">
          {existing ? (
            <Button variant={existing.cancelledAt ? 'secondary' : 'danger'} onClick={() => toggleCancelled(existing)} disabled={pending}>
              {existing.cancelledAt ? 'Restore shift' : 'Cancel shift'}
            </Button>
          ) : (
            <span />
          )}
          <div className="flex gap-2">
            <Button onClick={onClose}>Close</Button>
            <Button type="submit" variant="primary" disabled={pending}>
              {pending ? 'Saving…' : existing ? 'Save changes' : 'Create shift'}
            </Button>
          </div>
        </div>
      </form>
    </Modal>
  )
}
