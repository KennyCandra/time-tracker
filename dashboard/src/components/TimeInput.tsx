import { useState } from 'react'
import { Input, Select } from './Form'

const twoDigits = (count: number) => Array.from({ length: count }, (_, n) => String(n).padStart(2, '0'))
const HOURS = twoDigits(24)
const MINUTES = twoDigits(60)

interface TimeInputProps {
  /** Names the hour and minute lists for screen readers, e.g. "Start". */
  label: string
  /** `HH:MM`, or empty when no time is chosen. */
  value: string
  onChange(value: string): void
  required?: boolean
}

/** A 24-hour time picker. The browser's own picker follows the system setting and may show AM/PM. */
export function TimeInput({ label, value, onChange, required = false }: TimeInputProps) {
  const [hour = '', minute = ''] = value.split(':')

  return (
    <span className="flex items-center gap-1.5">
      <Select
        aria-label={`${label} hour`}
        className="num flex-1"
        required={required}
        value={hour}
        onChange={(e) => onChange(e.target.value && `${e.target.value}:${minute || '00'}`)}
      >
        {!(required && hour) && <option value="">--</option>}
        {HOURS.map((h) => (
          <option key={h}>{h}</option>
        ))}
      </Select>
      <span aria-hidden>:</span>
      <Select
        aria-label={`${label} minute`}
        className="num flex-1"
        disabled={!hour}
        value={minute}
        onChange={(e) => onChange(`${hour}:${e.target.value}`)}
      >
        {!hour && <option value="">--</option>}
        {MINUTES.map((m) => (
          <option key={m}>{m}</option>
        ))}
      </Select>
    </span>
  )
}

interface DateTimeInputProps extends TimeInputProps {
  /** Earliest day (`YYYY-MM-DD`). Also the day shown while no time is chosen. */
  minDay?: string
}

/** A date with a 24-hour time. The value is `YYYY-MM-DDTHH:MM`, and stays empty until a time is chosen. */
export function DateTimeInput({ label, value, onChange, required, minDay }: DateTimeInputProps) {
  const [valueDay, time = ''] = value.split('T')
  const [day, setDay] = useState(valueDay || minDay || '')
  const change = (nextDay: string, nextTime: string) => {
    setDay(nextDay)
    onChange(nextDay && nextTime && `${nextDay}T${nextTime}`)
  }

  return (
    <span className="flex flex-wrap items-center gap-2">
      <Input
        type="date"
        aria-label={`${label} date`}
        className="num flex-[1_1_9.5rem]"
        required
        min={minDay}
        value={day}
        onChange={(e) => change(e.target.value, time)}
      />
      <TimeInput label={label} required={required} value={time} onChange={(next) => change(day, next)} />
    </span>
  )
}
