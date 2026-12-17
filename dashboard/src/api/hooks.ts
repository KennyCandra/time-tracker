import { keepPreviousData, useMutation, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query'
import { addDays, shiftDays } from '../lib/time'
import { api, errorMessage } from './client'
import type { Correction, EntriesQuery, NewShift, Shift, ShiftChanges, SummaryQuery } from './types'

/** Every query key in one place, nested so a prefix invalidates a whole family. */
const queryKeys = {
  users: ['users'],
  entries: {
    all: ['entries'],
    list: (query: EntriesQuery) => ['entries', query],
  },
  shifts: {
    all: ['shifts'],
    week: (week: string) => ['shifts', week],
  },
  reports: {
    all: ['reports'],
    kpis: ['reports', 'kpis'],
    summary: (query: SummaryQuery) => ['reports', 'summary', query],
  },
} as const

/** Time entries feed the entries table, the KPIs and every report. */
export function invalidateEntryData(queryClient: QueryClient) {
  return Promise.all([
    queryClient.invalidateQueries({ queryKey: queryKeys.entries.all }),
    queryClient.invalidateQueries({ queryKey: queryKeys.reports.all }),
  ])
}

/** Shifts drive the week grid plus planned hours and lateness in reports. */
function invalidateShiftData(queryClient: QueryClient) {
  return Promise.all([
    queryClient.invalidateQueries({ queryKey: queryKeys.shifts.all }),
    queryClient.invalidateQueries({ queryKey: queryKeys.reports.all }),
  ])
}

const shiftWeekQuery = (week: string) => ({
  queryKey: queryKeys.shifts.week(week),
  queryFn: () => api.get('/shifts/', { query: { week } }),
})

export function useUsers() {
  return useQuery({ queryKey: queryKeys.users, queryFn: () => api.get('/users'), staleTime: 5 * 60_000 })
}

export function useEntries(query: EntriesQuery) {
  return useQuery({
    queryKey: queryKeys.entries.list(query),
    queryFn: () => api.get('/time-entries/', { query }),
    placeholderData: keepPreviousData,
  })
}

export function useKpis() {
  // Realtime pushes entry changes; the interval is a fallback for break changes and dropped connections.
  return useQuery({ queryKey: queryKeys.reports.kpis, queryFn: () => api.get('/reports/kpis'), refetchInterval: 60_000 })
}

export function useSummary(query: SummaryQuery) {
  return useQuery({
    queryKey: queryKeys.reports.summary(query),
    queryFn: () => api.get('/reports/summary', { query }),
    placeholderData: keepPreviousData,
  })
}

export function useShiftWeek(week: string) {
  return useQuery({ ...shiftWeekQuery(week), placeholderData: keepPreviousData })
}

export function useCorrectEntry() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, ...body }: Correction & { id: string }) => api.patch('/time-entries/{id}', { params: { id }, body }),
    onSuccess: () => invalidateEntryData(queryClient),
  })
}

export function useApproveEntry() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => api.patch('/time-entries/{id}/approve', { params: { id } }),
    onSuccess: () => invalidateEntryData(queryClient),
  })
}

export function useCreateShift() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (body: NewShift) => api.post('/shifts/', { body }),
    onSuccess: () => invalidateShiftData(queryClient),
  })
}

export function useUpdateShift() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, ...body }: ShiftChanges & { id: string }) => api.patch('/shifts/{id}', { params: { id }, body }),
    onSuccess: () => invalidateShiftData(queryClient),
  })
}

interface ShiftCopy {
  userId: string
  userName: string
  plannedStart: string
  plannedEnd: string
  location: string | null
}

export interface CopyWeekResult {
  sourceFrom: string
  sourceTo: string
  attempted: number
  created: number
  clashes: (ShiftCopy & { message: string })[]
}

const copyOneWeekLater = (shift: Shift): ShiftCopy => ({
  userId: shift.userId,
  userName: shift.userName,
  plannedStart: shiftDays(shift.plannedStart, 7),
  plannedEnd: shiftDays(shift.plannedEnd, 7),
  location: shift.location,
})

/** Re-creates last week's active shifts one week later. Each POST stands alone, so clashes don't block the rest. */
export function useCopyLastWeek() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (week: string): Promise<CopyWeekResult> => {
      const source = await queryClient.fetchQuery(shiftWeekQuery(addDays(week, -7)))
      const copies = source.shifts.filter((shift) => !shift.cancelledAt).map(copyOneWeekLater)
      const results = await Promise.allSettled(
        copies.map(({ userId, plannedStart, plannedEnd, location }) =>
          api.post('/shifts/', { body: { userId, plannedStart, plannedEnd, location } }),
        ),
      )
      const clashes = results.flatMap((result, i) =>
        result.status === 'rejected' ? [{ ...copies[i]!, message: errorMessage(result.reason) }] : [],
      )
      return { sourceFrom: source.from, sourceTo: source.to, attempted: copies.length, created: copies.length - clashes.length, clashes }
    },
    onSettled: () => invalidateShiftData(queryClient),
  })
}

export function useExportCsv() {
  return useMutation({ mutationFn: (query: SummaryQuery) => api.download('/reports/export', { query }) })
}
