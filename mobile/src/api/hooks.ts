import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
  type QueryClient,
} from '@tanstack/react-query';

import { sessionStore } from '@/auth/sessionStore';
import type { DayRange } from '@/lib/format';

import { api } from './client';
import type { AuthResponse, Profile } from './types';

/** Every query key lives here so invalidation stays consistent. */
export const queryKeys = {
  me: ['me'] as const,
  current: ['time-entries', 'current'] as const,
  myEntries: ['time-entries', 'my'] as const,
  myEntriesInRange: (range: DayRange) => [...queryKeys.myEntries, 'range', range] as const,
  myEntriesHistory: ['time-entries', 'my', 'history'] as const,
  myShifts: ['shifts', 'my'] as const,
  myShiftsInRange: (range: DayRange) => [...queryKeys.myShifts, range] as const,
};

/** A week or a day never holds more entries than this, so a range fits in one page. */
const RANGE_PAGE_SIZE = 100;
const HISTORY_PAGE_SIZE = 20;
const CURRENT_REFRESH_MS = 60_000;

/* ---------- Auth ---------- */

async function startSession(queryClient: QueryClient, { user, session }: AuthResponse): Promise<void> {
  if (!session) return;
  queryClient.setQueryData<Profile>(queryKeys.me, user);
  await sessionStore.set(session);
}

export function useSignIn() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: { email: string; password: string }) => api.post('/auth/login', { body }),
    onSuccess: (result) => startSession(queryClient, result),
  });
}

/** Resolves with `session: null` when the account still needs email confirmation. */
export function useRegister() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: { name: string; email: string; password: string }) => api.post('/auth/register', { body }),
    onSuccess: (result) => startSession(queryClient, result),
  });
}

export function useForgotPassword() {
  return useMutation({
    mutationFn: (email: string) => api.post('/auth/forgot-password', { body: { email } }),
  });
}

/* ---------- Profile ---------- */

export function useMe() {
  return useQuery({ queryKey: queryKeys.me, queryFn: () => api.get('/auth/me') });
}

export function useUploadAvatar() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (form: FormData) => api.upload('/me/avatar', form),
    onSuccess: (profile) => queryClient.setQueryData<Profile>(queryKeys.me, profile),
  });
}

/* ---------- Time entries ---------- */

export function useCurrentStatus() {
  return useQuery({
    queryKey: queryKeys.current,
    queryFn: () => api.get('/time-entries/current'),
    refetchInterval: CURRENT_REFRESH_MS,
  });
}

export function useMyEntries(range: DayRange) {
  return useQuery({
    queryKey: queryKeys.myEntriesInRange(range),
    queryFn: () => api.get('/time-entries/my', { query: { ...range, pageSize: RANGE_PAGE_SIZE } }),
  });
}

export function useEntryHistory(enabled: boolean) {
  return useInfiniteQuery({
    queryKey: queryKeys.myEntriesHistory,
    enabled,
    queryFn: ({ pageParam }) =>
      api.get('/time-entries/my', { query: { page: pageParam, pageSize: HISTORY_PAGE_SIZE } }),
    initialPageParam: 1,
    getNextPageParam: (last) => (last.page < last.totalPages ? last.page + 1 : undefined),
  });
}

/** Clock actions change both the live status and the entry lists. */
export function invalidateEntryData(queryClient: QueryClient) {
  return Promise.all([
    queryClient.invalidateQueries({ queryKey: queryKeys.current }),
    queryClient.invalidateQueries({ queryKey: queryKeys.myEntries }),
  ]);
}

/** The live status carries today's shift, so it changes along with the shift list. */
export function invalidateShiftData(queryClient: QueryClient) {
  return Promise.all([
    queryClient.invalidateQueries({ queryKey: queryKeys.current }),
    queryClient.invalidateQueries({ queryKey: queryKeys.myShifts }),
  ]);
}

function useTimeEntryMutation<TResult, TVariables = void>(mutationFn: (variables: TVariables) => Promise<TResult>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSettled: () => invalidateEntryData(queryClient),
  });
}

export const useClockIn = () => useTimeEntryMutation(() => api.post('/time-entries/clock-in'));

export const useClockOut = () => useTimeEntryMutation(() => api.post('/time-entries/clock-out'));

export const useStartBreak = () =>
  useTimeEntryMutation((entryId: string) => api.post('/time-entries/{id}/breaks', { path: { id: entryId } }));

export const useEndBreak = () =>
  useTimeEntryMutation((breakId: string) => api.patch('/breaks/{id}/end', { path: { id: breakId } }));

/* ---------- Shifts ---------- */

export function useMyShifts(range: DayRange) {
  return useQuery({
    queryKey: queryKeys.myShiftsInRange(range),
    queryFn: () => api.get('/shifts/my', { query: { ...range, includeCancelled: 'true' } }),
  });
}
