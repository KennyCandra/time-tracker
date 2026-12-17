import { Navigate, Route, Routes } from 'react-router-dom'
import { RequireAdmin } from './auth/RequireAdmin'
import { Layout } from './components/Layout'
import { Entries } from './pages/Entries'
import { Login } from './pages/Login'
import { Overview } from './pages/Overview'
import { Reports } from './pages/Reports'
import { Shifts } from './pages/Shifts'

export function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route element={<RequireAdmin />}>
        <Route element={<Layout />}>
          <Route index element={<Overview />} />
          <Route path="entries" element={<Entries />} />
          <Route path="shifts" element={<Shifts />} />
          <Route path="reports" element={<Reports />} />
        </Route>
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
