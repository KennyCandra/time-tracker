import { useLiveStatus, type LiveStatus } from '../lib/realtime'

const STATES: Record<LiveStatus, { label: string; className: string; dot: string }> = {
  live: { label: 'Live', className: 'bg-live-soft text-live-fg', dot: 'bg-live animate-pulse' },
  connecting: { label: 'Connecting…', className: 'bg-subtle text-fg-muted', dot: 'bg-fg-muted' },
  offline: { label: 'Not live', className: 'bg-subtle text-fg-muted', dot: 'bg-fg-muted' },
}

export function LiveIndicator() {
  const state = STATES[useLiveStatus()]
  return (
    <span role="status" className={`inline-flex items-center gap-2 rounded-full px-3 py-2 text-[13px] font-semibold ${state.className}`}>
      <span aria-hidden="true" className={`size-2 rounded-full ${state.dot}`} />
      {state.label}
    </span>
  )
}
