import type { ReactNode } from 'react'

type BadgeTone = 'neutral' | 'primary' | 'overtime' | 'unscheduled' | 'danger' | 'live'

const TONES: Record<BadgeTone, string> = {
  neutral: 'bg-subtle text-fg-muted',
  primary: 'bg-primary-soft text-primary-fg',
  overtime: 'bg-overtime-soft text-overtime-fg',
  // Unscheduled work is always purple with a dashed outline, matching the shift grid.
  unscheduled: 'border border-dashed border-unscheduled text-unscheduled-fg',
  danger: 'bg-danger-soft text-danger-fg',
  live: 'bg-live-soft text-live-fg',
}

export function Badge({ tone = 'neutral', title, children }: { tone?: BadgeTone; title?: string; children: ReactNode }) {
  return (
    <span title={title} className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-semibold whitespace-nowrap ${TONES[tone]}`}>
      {children}
    </span>
  )
}
