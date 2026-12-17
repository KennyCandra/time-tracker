/**
 * Calendar maths in the business timezone. A "day" is a `YYYY-MM-DD` string for a local Cairo day,
 * the same format the API takes for its date parameters. Weeks start on Sunday.
 */
export const TIME_ZONE = 'Africa/Cairo'

const partsFormat = new Intl.DateTimeFormat('en-CA', {
  timeZone: TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
})

const offsetFormat = new Intl.DateTimeFormat('en-US', { timeZone: TIME_ZONE, timeZoneName: 'longOffset' })

/** The Cairo wall-clock day and time (`HH:mm`) of an instant. */
export function localParts(instant: string | Date): { day: string; time: string } {
  const parts = Object.fromEntries(partsFormat.formatToParts(new Date(instant)).map((p) => [p.type, p.value]))
  return { day: `${parts.year}-${parts.month}-${parts.day}`, time: `${parts.hour}:${parts.minute}` }
}

export const today = () => localParts(new Date()).day

const dayToUtc = (day: string) => new Date(`${day}T00:00:00Z`)

export function addDays(day: string, amount: number): string {
  const date = dayToUtc(day)
  date.setUTCDate(date.getUTCDate() + amount)
  return date.toISOString().slice(0, 10)
}

/** The Sunday that starts the week containing `day`. */
export const weekStart = (day: string) => addDays(day, -dayToUtc(day).getUTCDay())

export const weekDays = (start: string) => Array.from({ length: 7 }, (_, i) => addDays(start, i))

/** Cairo's UTC offset at an instant, e.g. "+02:00" (or "+03:00" in summer time). */
function offsetAt(epochMs: number): string {
  const name = offsetFormat.formatToParts(epochMs).find((p) => p.type === 'timeZoneName')?.value ?? 'GMT'
  return name === 'GMT' ? '+00:00' : name.slice(3)
}

const offsetMinutes = (offset: string) => (offset.startsWith('-') ? -1 : 1) * (Number(offset.slice(1, 3)) * 60 + Number(offset.slice(4, 6)))

/** An ISO timestamp with Cairo's offset for a local day and `HH:mm` time, e.g. "2026-12-17T09:00:00+02:00". */
export function toZonedIso(day: string, time: string): string {
  const asUtc = Date.parse(`${day}T${time}:00Z`)
  const offset = offsetAt(asUtc - offsetMinutes(offsetAt(asUtc)) * 60_000)
  return `${day}T${time}:00${offset}`
}

/** Value for an `<input type="datetime-local">`, in Cairo time. */
export function toDateTimeInput(instant: string): string {
  const { day, time } = localParts(instant)
  return `${day}T${time}`
}

export const fromDateTimeInput = (value: string) => toZonedIso(value.slice(0, 10), value.slice(11, 16))

/** Moves an instant by whole local days, keeping its wall-clock time across DST changes. */
export function shiftDays(instant: string, amount: number): string {
  const { day, time } = localParts(instant)
  return toZonedIso(addDays(day, amount), time)
}

export const minutesBetween = (from: string, to: number) => Math.max(0, Math.floor((to - Date.parse(from)) / 60_000))
