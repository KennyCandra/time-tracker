import type { SupabaseClient } from '@supabase/supabase-js'
import { useQueryClient } from '@tanstack/react-query'
import { useEffect } from 'react'
import { invalidateEntryData } from '../api/hooks'
import { sessionStore } from '../auth/session'
import { createStore, useStore } from './store'

export type LiveStatus = 'connecting' | 'live' | 'offline'

const { VITE_SUPABASE_URL: url, VITE_SUPABASE_ANON_KEY: anonKey } = import.meta.env
const config = url && anonKey ? { url, anonKey } : null

const statusStore = createStore<LiveStatus>(config ? 'connecting' : 'offline')

export const useLiveStatus = () => useStore(statusStore)

let client: Promise<SupabaseClient> | null = null

/** supabase-js is only needed for Realtime, so it is loaded on demand in its own chunk. */
function loadClient({ url, anonKey }: NonNullable<typeof config>): Promise<SupabaseClient> {
  client ??= import('@supabase/supabase-js').then(({ createClient }) =>
    // Auth lives in the backend, so this client never stores or refreshes a Supabase session itself.
    createClient(url, anonKey, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } }),
  )
  return client
}

/**
 * Subscribes to row changes on `public.time_entries` and refetches the data that depends on them.
 * Row-level security reads the `user_role` claim from the admin's JWT, so the socket carries the
 * current access token and is re-authorised whenever the API client refreshes it.
 */
export function useLiveUpdates() {
  const queryClient = useQueryClient()

  useEffect(() => {
    if (!config) return
    let stop: (() => void) | null = null
    let unmounted = false

    void loadClient(config).then((supabase) => {
      if (unmounted) return

      const authorize = () => {
        const token = sessionStore.get()?.tokens.accessToken
        if (token) void supabase.realtime.setAuth(token)
      }
      authorize()
      const stopAuthorizing = sessionStore.subscribe(authorize)

      const channel = supabase
        .channel('admin:time_entries')
        .on('postgres_changes', { event: '*', schema: 'public', table: 'time_entries' }, () => void invalidateEntryData(queryClient))
        .subscribe((status) => {
          statusStore.set(status === 'SUBSCRIBED' ? 'live' : status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' ? 'offline' : 'connecting')
        })

      stop = () => {
        stopAuthorizing()
        void supabase.removeChannel(channel)
      }
    })

    return () => {
      unmounted = true
      stop?.()
    }
  }, [queryClient])
}
