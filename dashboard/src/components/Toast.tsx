import { useCallback, useMemo, useRef, useState, type ReactNode } from 'react'
import { AlertIcon, CheckIcon } from './icons'
import { ToastContext, type ToastTone } from './useToast'

interface ToastMessage {
  id: number
  tone: ToastTone
  message: string
}

const DURATION_MS = 4500

/** Short confirmations ("Entry approved") and background errors, stacked bottom-right as in the design. */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastMessage[]>([])
  const nextId = useRef(0)

  const show = useCallback((message: string, tone: ToastTone = 'success') => {
    const id = nextId.current++
    setToasts((current) => [...current, { id, tone, message }])
    window.setTimeout(() => setToasts((current) => current.filter((toast) => toast.id !== id)), DURATION_MS)
  }, [])

  const value = useMemo(() => ({ show }), [show])

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="pointer-events-none fixed right-6 bottom-6 z-50 flex flex-col items-end gap-2">
        {toasts.map((toast) =>
          toast.tone === 'success' ? (
            <div key={toast.id} role="status" className="flex items-center gap-2.5 rounded-xl bg-ink px-4 py-3 text-sm text-white shadow-lg">
              <CheckIcon className="text-emerald-400" />
              {toast.message}
            </div>
          ) : (
            <div
              key={toast.id}
              role="alert"
              className="flex items-center gap-2.5 rounded-xl border border-danger/30 bg-danger-soft px-4 py-3 text-sm text-danger-fg shadow-lg"
            >
              <AlertIcon />
              {toast.message}
            </div>
          ),
        )}
      </div>
    </ToastContext.Provider>
  )
}
