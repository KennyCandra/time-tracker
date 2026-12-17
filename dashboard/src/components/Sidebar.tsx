import type { ComponentType } from 'react'
import { NavLink } from 'react-router-dom'
import { useEntries } from '../api/hooks'
import { useAuth } from '../auth/useAuth'
import { useTheme } from '../lib/theme'
import { Avatar } from './Avatar'
import { CalendarIcon, ClockIcon, DashboardIcon, LogOutIcon, MoonIcon, ReportIcon, StopwatchIcon, SunIcon } from './icons'

const PENDING_QUERY = { status: 'pending', pageSize: 1 } as const

function NavItem({ to, label, icon: Icon, count }: { to: string; label: string; icon: ComponentType; count?: number }) {
  return (
    <NavLink
      to={to}
      end
      className={({ isActive }) =>
        `flex h-11 items-center gap-3 rounded-[10px] px-3 text-sm transition-colors ${
          isActive ? 'bg-slate-800 font-semibold text-white' : 'font-medium text-slate-300 hover:bg-slate-800/60 hover:text-white'
        }`
      }
    >
      <Icon />
      {label}
      {count !== undefined && count > 0 && (
        <span className="ml-auto rounded-full bg-slate-700 px-2 py-0.5 text-xs text-slate-200" aria-label={`${count} pending`}>
          {count}
        </span>
      )}
    </NavLink>
  )
}

export function Sidebar() {
  const { session, logout } = useAuth()
  const [theme, toggleTheme] = useTheme()
  const pending = useEntries(PENDING_QUERY).data?.total

  return (
    <aside className="flex flex-col gap-7 bg-ink px-4 py-6 text-slate-300 lg:sticky lg:top-0 lg:h-screen lg:w-58 lg:shrink-0">
      <div className="flex items-center gap-2.5 px-2">
        <span className="flex size-[34px] items-center justify-center rounded-[10px] bg-primary text-white">
          <StopwatchIcon strokeWidth={2.2} />
        </span>
        <span className="num text-lg font-bold text-white">Time Tracker</span>
      </div>

      <nav aria-label="Dashboard" className="flex flex-col gap-1">
        <NavItem to="/" label="Dashboard" icon={DashboardIcon} />
        <NavItem to="/entries" label="Time entries" icon={ClockIcon} count={pending} />
        <NavItem to="/shifts" label="Shifts" icon={CalendarIcon} />
        <NavItem to="/reports" label="Reports" icon={ReportIcon} />
      </nav>

      <div className="mt-auto flex flex-col gap-2">
        <button
          type="button"
          onClick={toggleTheme}
          className="flex h-10 items-center gap-3 rounded-[10px] px-3 text-sm font-medium hover:bg-slate-800/60 hover:text-white"
        >
          {theme === 'dark' ? <SunIcon /> : <MoonIcon />}
          {theme === 'dark' ? 'Light mode' : 'Dark mode'}
        </button>
        {session && (
          <div className="flex items-center gap-2.5 border-t border-slate-800 px-2 pt-3">
            <Avatar name={session.user.name} className="bg-slate-700 text-white" />
            <div className="flex min-w-0 flex-1 flex-col">
              <span className="truncate text-sm font-semibold text-white">{session.user.name}</span>
              <span className="text-xs text-slate-400 capitalize">{session.user.role}</span>
            </div>
            <button type="button" onClick={logout} aria-label="Sign out" title="Sign out" className="rounded-lg p-2 hover:bg-slate-800 hover:text-white">
              <LogOutIcon />
            </button>
          </div>
        )}
      </div>
    </aside>
  )
}
