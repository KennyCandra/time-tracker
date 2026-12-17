import { initials } from '../lib/format'

export function Avatar({ name, className = 'bg-primary-soft text-primary-fg' }: { name: string; className?: string }) {
  return (
    <span aria-hidden="true" className={`flex size-9 shrink-0 items-center justify-center rounded-full text-[13px] font-semibold ${className}`}>
      {initials(name)}
    </span>
  )
}
