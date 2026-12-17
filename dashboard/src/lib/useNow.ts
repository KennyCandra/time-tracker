import { useEffect, useState } from 'react'

/** The current time in epoch ms, re-rendering every `intervalMs` (used for live elapsed timers). */
export function useNow(intervalMs: number): number {
  const [now, setNow] = useState(Date.now)
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), intervalMs)
    return () => window.clearInterval(id)
  }, [intervalMs])
  return now
}
