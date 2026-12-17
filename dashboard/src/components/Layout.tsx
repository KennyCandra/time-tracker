import { Outlet } from 'react-router-dom'
import { useLiveUpdates } from '../lib/realtime'
import { Sidebar } from './Sidebar'

export function Layout() {
  useLiveUpdates()

  return (
    <div className="flex min-h-screen flex-col lg:flex-row">
      <Sidebar />
      <main className="flex min-w-0 flex-1 flex-col gap-5 px-5 pt-7 pb-10 sm:px-8">
        <Outlet />
      </main>
    </div>
  )
}
