import type { ReactNode } from 'react'

interface KpiTileProps {
  label: string
  value: ReactNode
  hint?: ReactNode
  highlight?: boolean
}

export function KpiTile({ label, value, hint, highlight = false }: KpiTileProps) {
  return (
    <div className="flex flex-col gap-2 rounded-2xl border border-line bg-surface px-5 py-[18px]">
      <span className="text-[13px] font-medium text-fg-muted">{label}</span>
      <span className={`num text-[34px] leading-tight font-semibold ${highlight ? 'text-overtime' : ''}`}>{value}</span>
      {hint && <span className="text-[13px] text-fg-muted">{hint}</span>}
    </div>
  )
}
