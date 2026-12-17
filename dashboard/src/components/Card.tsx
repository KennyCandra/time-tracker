import type { ReactNode } from 'react'

interface CardProps {
  title?: ReactNode
  aside?: ReactNode
  className?: string
  children: ReactNode
}

/** The white rounded panel used for every section in the design. */
export function Card({ title, aside, className = '', children }: CardProps) {
  return (
    <section className={`flex flex-col gap-4 rounded-2xl border border-line bg-surface p-5 ${className}`}>
      {(title || aside) && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          {title && <h2 className="text-base font-semibold">{title}</h2>}
          {aside}
        </div>
      )}
      {children}
    </section>
  )
}
