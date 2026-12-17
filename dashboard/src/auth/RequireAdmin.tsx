import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { Button } from '../components/Button'
import { AlertIcon } from '../components/icons'
import { isAdminRole } from './session'
import { useAuth } from './useAuth'

/** Guards the dashboard: signed-out users go to /login, non-admin roles see a clear refusal. */
export function RequireAdmin() {
  const { session, logout } = useAuth()
  const location = useLocation()

  if (!session) return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />

  if (!isAdminRole(session.user.role)) {
    return (
      <main className="flex min-h-screen items-center justify-center px-4">
        <div role="alert" className="flex max-w-sm flex-col items-center gap-4 rounded-2xl border border-line bg-surface p-8 text-center">
          <span className="flex size-12 items-center justify-center rounded-full bg-danger-soft text-danger-fg">
            <AlertIcon size={24} />
          </span>
          <h1 className="num text-xl font-bold">Admins only</h1>
          <p className="text-sm text-fg-muted">
            You're signed in as <strong className="text-fg">{session.user.name}</strong>, an {session.user.role}. The dashboard is for admins
            and managers; use the mobile app to track your time.
          </p>
          <Button variant="primary" onClick={logout}>
            Sign in with another account
          </Button>
        </div>
      </main>
    )
  }

  return <Outlet />
}
