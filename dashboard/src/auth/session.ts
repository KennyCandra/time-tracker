import type { Profile, Role, Tokens } from '../api/types'
import { createStore } from '../lib/store'

export interface Session {
  user: Profile
  tokens: Tokens
}

const STORAGE_KEY = 'tt.session'
const ADMIN_ROLES: readonly Role[] = ['admin', 'manager']

export const isAdminRole = (role: Role) => ADMIN_ROLES.includes(role)

function readStoredSession(): Session | null {
  const raw = localStorage.getItem(STORAGE_KEY)
  if (!raw) return null
  try {
    return JSON.parse(raw) as Session
  } catch {
    return null
  }
}

/** The signed-in session, persisted to localStorage. Shared by the API client, realtime and React. */
export const sessionStore = createStore<Session | null>(readStoredSession())

export function saveSession(session: Session | null) {
  if (session) localStorage.setItem(STORAGE_KEY, JSON.stringify(session))
  else localStorage.removeItem(STORAGE_KEY)
  sessionStore.set(session)
}

// Keep tabs in sync: signing out (or a token refresh) in one tab applies to all of them.
window.addEventListener('storage', (event) => {
  if (event.key === STORAGE_KEY) sessionStore.set(readStoredSession())
})
