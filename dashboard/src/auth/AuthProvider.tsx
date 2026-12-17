import { useQueryClient } from '@tanstack/react-query'
import { useCallback, useEffect, useMemo, type ReactNode } from 'react'
import { api, ApiError } from '../api/client'
import { useStore } from '../lib/store'
import { saveSession, sessionStore } from './session'
import { AuthContext } from './useAuth'

export function AuthProvider({ children }: { children: ReactNode }) {
  const session = useStore(sessionStore)
  const queryClient = useQueryClient()

  // Covers explicit logout, a failed token refresh and logout in another tab alike.
  useEffect(() => {
    if (!session) queryClient.clear()
  }, [session, queryClient])

  const login = useCallback(async (email: string, password: string) => {
    const { user, session: tokens } = await api.post('/auth/login', { body: { email, password } })
    if (!tokens) throw new ApiError(401, 'This account has no active session yet. Confirm your email first.')
    const next = { user, tokens }
    saveSession(next)
    return next
  }, [])

  const logout = useCallback(() => saveSession(null), [])

  const value = useMemo(() => ({ session, login, logout }), [session, login, logout])
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
