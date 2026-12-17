import { useMutation } from '@tanstack/react-query'
import { useState, type FormEvent } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { Button } from '../components/Button'
import { Field, FormError, Input } from '../components/Form'
import { StopwatchIcon } from '../components/icons'
import { useAuth } from '../auth/useAuth'

export function Login() {
  const { session, login } = useAuth()
  const location = useLocation()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const signIn = useMutation({ mutationFn: () => login(email.trim(), password) })

  if (session) {
    const from = (location.state as { from?: string } | null)?.from ?? '/'
    return <Navigate to={from} replace />
  }

  const submit = (event: FormEvent) => {
    event.preventDefault()
    signIn.mutate()
  }

  return (
    <main className="flex min-h-screen items-center justify-center px-4">
      <form onSubmit={submit} className="flex w-full max-w-sm flex-col gap-5 rounded-2xl border border-line bg-surface p-8 shadow-sm">
        <div className="flex items-center gap-2.5">
          <span className="flex size-[34px] items-center justify-center rounded-[10px] bg-primary text-white">
            <StopwatchIcon strokeWidth={2.2} />
          </span>
          <span className="num text-lg font-bold">Time Tracker</span>
        </div>
        <div className="flex flex-col gap-1">
          <h1 className="num text-2xl font-bold">Admin sign in</h1>
          <p className="text-sm text-fg-muted">Manage time entries, shifts and reports.</p>
        </div>

        <Field label="Email">
          <Input type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} />
        </Field>
        <Field label="Password">
          <Input type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
        </Field>

        {signIn.error && <FormError>{signIn.error.message}</FormError>}

        <Button type="submit" variant="primary" disabled={signIn.isPending}>
          {signIn.isPending ? 'Signing in…' : 'Sign in'}
        </Button>
      </form>
    </main>
  )
}
