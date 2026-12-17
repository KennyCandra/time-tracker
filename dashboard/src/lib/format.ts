/** Display formatting. Instants are shown in Cairo time; `day` strings are already local days. */
import type { Period } from '../api/types'
import { TIME_ZONE } from './time'

const LOCALE = 'en-GB'

const instantFormat = (options: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(LOCALE, { timeZone: TIME_ZONE, ...options })
// Local days are formatted as UTC midnight so the calendar date never shifts.
const dayFormat = (options: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(LOCALE, { timeZone: 'UTC', ...options })
const asDate = (day: string) => new Date(`${day}T00:00:00Z`)

const time = instantFormat({ hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
const weekdayDate = instantFormat({ weekday: 'short', day: 'numeric' })
const fullDate = instantFormat({ weekday: 'short', day: 'numeric', month: 'short' })
const dayHeader = dayFormat({ weekday: 'short', day: 'numeric' })
const dayLong = dayFormat({ weekday: 'short', day: 'numeric', month: 'short' })
const dayRange = dayFormat({ day: 'numeric', month: 'short', year: 'numeric' })
const monthYear = dayFormat({ month: 'long', year: 'numeric' })

/** "09:00" */
export const formatTime = (instant: string) => time.format(new Date(instant))
/** "Tue 15" */
export const formatWeekday = (instant: string) => weekdayDate.format(new Date(instant))
/** "Thu 17 Dec" */
export const formatDate = (instant: string) => fullDate.format(new Date(instant))
/** "09:00–17:00" */
export const formatTimeRange = (start: string, end: string) => `${formatTime(start)}–${formatTime(end)}`

/** "Sun 13" for a local day. */
export const formatDayHeader = (day: string) => dayHeader.format(asDate(day))
/** "Sun 13 Dec" for a local day. */
export const formatDay = (day: string) => dayLong.format(asDate(day))
/** "13–19 Dec 2026" */
export const formatDayRange = (from: string, to: string) => dayRange.formatRange(asDate(from), asDate(to))

/** Labels a report bucket by its first day. */
export function formatPeriod(period: Period, start: string): string {
  if (period === 'month') return monthYear.format(asDate(start))
  return period === 'week' ? `Week of ${formatDay(start)}` : formatDay(start)
}

/** "35m", "9h 05m" */
export function formatDuration(minutes: number): string {
  const hours = Math.floor(minutes / 60)
  const rest = minutes % 60
  return hours === 0 ? `${rest}m` : `${hours}h ${String(rest).padStart(2, '0')}m`
}

export const firstName = (name: string) => name.split(' ')[0] ?? name

export const initials = (name: string) =>
  name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('')
