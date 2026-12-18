import { RealtimeClient } from '@supabase/realtime-js';
import { useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';

import { invalidateEntryData, invalidateShiftData } from '@/api/hooks';
import { sessionStore } from '@/auth/sessionStore';

const url = process.env.EXPO_PUBLIC_SUPABASE_URL?.replace(/\/$/, '');
const anonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

/**
 * Keeps the signed-in employee's data live over a WebSocket: an approval, correction or shift change
 * made by an admin shows up by itself. Row-level security limits the stream to the employee's own rows.
 * Without the Supabase variables the app still works and falls back to its regular refreshes.
 */
export function useLiveUpdates() {
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!url || !anonKey) return;
    let unmounted = false;

    // Realtime asks for the token again on every heartbeat, so a refreshed session is picked up.
    const realtime = new RealtimeClient(`${url.replace(/^http/, 'ws')}/realtime/v1`, {
      params: { apikey: anonKey },
      accessToken: async () => sessionStore.get()?.accessToken ?? null,
    });
    const stopAuthorizing = sessionStore.subscribe(() => void realtime.setAuth());

    const refreshEntries = () => void invalidateEntryData(queryClient);
    const refreshShifts = () => void invalidateShiftData(queryClient);

    // The channel joins with whatever token is set at that moment, so wait for it before subscribing.
    void realtime.setAuth().then(() => {
      if (unmounted) return;
      realtime
        .channel('employee:live')
        .on('postgres_changes', { event: '*', schema: 'public', table: 'time_entries' }, refreshEntries)
        .on('postgres_changes', { event: '*', schema: 'public', table: 'breaks' }, refreshEntries)
        .on('postgres_changes', { event: '*', schema: 'public', table: 'shifts' }, refreshShifts)
        .subscribe((status) => {
          // iOS drops the socket in the background: catch up on anything missed after a reconnect.
          if (status !== 'SUBSCRIBED') return;
          refreshEntries();
          refreshShifts();
        });
    });

    return () => {
      unmounted = true;
      stopAuthorizing();
      void realtime.removeAllChannels();
    };
  }, [queryClient]);
}
