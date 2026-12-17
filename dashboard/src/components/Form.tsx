import type { InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from 'react'
import { AlertIcon } from './icons'

const CONTROL =
  'rounded-[10px] border border-line-strong bg-surface px-2.5 text-sm text-fg focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/25 disabled:opacity-60'

/** A labelled form control. The label wraps the control, so no ids are needed. */
export function Field({ label, hint, className = '', children }: { label: string; hint?: ReactNode; className?: string; children: ReactNode }) {
  return (
    <label className={`flex flex-col gap-1.5 ${className}`}>
      <span className="text-xs font-semibold text-fg-muted">{label}</span>
      {children}
      {hint && <span className="text-xs text-fg-muted">{hint}</span>}
    </label>
  )
}

export function Input({ className = '', ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return <input className={`h-10 ${CONTROL} ${className}`} {...props} />
}

export function Select({ className = '', ...props }: SelectHTMLAttributes<HTMLSelectElement>) {
  return <select className={`h-10 ${CONTROL} ${className}`} {...props} />
}

export function Textarea({ className = '', ...props }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={`resize-y py-2.5 ${CONTROL} ${className}`} {...props} />
}

/** An inline error, shown exactly as the API worded it. */
export function FormError({ children }: { children: ReactNode }) {
  return (
    <p role="alert" className="flex items-start gap-2 rounded-[10px] border border-danger/30 bg-danger-soft px-3 py-2.5 text-sm text-danger-fg">
      <AlertIcon size={16} className="mt-0.5 shrink-0" />
      <span>{children}</span>
    </p>
  )
}
