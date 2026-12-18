import { useState, type FormEvent } from 'react'
import { useCorrectEntry } from '../../api/hooks'
import type { TimeEntry } from '../../api/types'
import { Button } from '../../components/Button'
import { Field, FormError, Textarea } from '../../components/Form'
import { DateTimeInput } from '../../components/TimeInput'
import { useToast } from '../../components/useToast'
import { formatDate, formatTimeRange, formatWeekday } from '../../lib/format'
import { fromDateTimeInput, toDateTimeInput } from '../../lib/time'

const MIN_NOTE_LENGTH = 3

/** Side panel for correcting an entry's times. Render it with `key={entry.id}` so its form resets per entry. */
export function CorrectionPanel({ entry, onClose }: { entry: TimeEntry; onClose(): void }) {
  const initialIn = toDateTimeInput(entry.clockIn)
  const initialOut = entry.clockOut ? toDateTimeInput(entry.clockOut) : ''
  const [clockIn, setClockIn] = useState(initialIn)
  const [clockOut, setClockOut] = useState(initialOut)
  const [note, setNote] = useState('')
  const correct = useCorrectEntry()
  const toast = useToast()

  const plan = entry.shift ? `planned ${formatTimeRange(entry.shift.plannedStart, entry.shift.plannedEnd)}` : 'no planned shift'

  const submit = (event: FormEvent) => {
    event.preventDefault()
    correct.mutate(
      {
        id: entry.id,
        note: note.trim(),
        // Only send the times that changed, so the audit trail stays precise.
        clockIn: clockIn !== initialIn ? fromDateTimeInput(clockIn) : undefined,
        clockOut: clockOut && clockOut !== initialOut ? fromDateTimeInput(clockOut) : undefined,
      },
      {
        onSuccess: () => {
          toast.show(`Entry corrected · ${entry.userName}, ${formatWeekday(entry.clockIn)}`)
          onClose()
        },
      },
    )
  }

  return (
    <aside aria-label="Correct entry" className="flex-[1_1_300px] rounded-2xl border border-line bg-surface p-5 lg:sticky lg:top-7">
      <form onSubmit={submit} className="flex flex-col gap-3.5">
        <div className="flex flex-col gap-1">
          <h2 className="text-[17px] font-semibold">Correct entry</h2>
          <p className="text-[13px] text-fg-muted">
            {entry.userName} · {formatDate(entry.clockIn)} · {plan}
          </p>
        </div>

        <div className="flex flex-col gap-2.5">
          <Field label="Clock in">
            <DateTimeInput label="Clock in" required value={clockIn} onChange={setClockIn} />
          </Field>
          <Field label="Clock out">
            <DateTimeInput label="Clock out" value={clockOut} minDay={clockIn.split('T')[0]} onChange={setClockOut} />
          </Field>
        </div>

        <Field label="Reason (required)" hint={`At least ${MIN_NOTE_LENGTH} characters. Saved with the entry.`}>
          <Textarea
            rows={3}
            required
            minLength={MIN_NOTE_LENGTH}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="e.g. Forgot to clock out — confirmed with shift lead."
          />
        </Field>

        {correct.error && <FormError>{correct.error.message}</FormError>}

        <div className="flex justify-end gap-2">
          <Button onClick={onClose}>Cancel</Button>
          <Button type="submit" variant="primary" disabled={correct.isPending || note.trim().length < MIN_NOTE_LENGTH}>
            {correct.isPending ? 'Saving…' : 'Save correction'}
          </Button>
        </div>
      </form>
    </aside>
  )
}
