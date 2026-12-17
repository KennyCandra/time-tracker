import { useEffect, useRef, type ReactNode } from 'react'
import { CloseIcon } from './icons'

interface ModalProps {
  title: string
  description?: ReactNode
  onClose(): void
  children: ReactNode
}

/**
 * A modal dialog built on the native <dialog>: focus trapping, Escape and the backdrop come from the browser.
 * It opens when mounted, so render it conditionally.
 */
export function Modal({ title, description, onClose, children }: ModalProps) {
  const ref = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const dialog = ref.current
    if (dialog && !dialog.open) dialog.showModal()
  }, [])

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      aria-labelledby="modal-title"
      className="m-auto w-[min(480px,calc(100vw-2rem))] rounded-2xl border border-line bg-surface p-0 text-fg shadow-2xl backdrop:bg-ink/50"
    >
      <div className="flex flex-col gap-4 p-6">
        <header className="flex items-start justify-between gap-4">
          <div className="flex flex-col gap-1">
            <h2 id="modal-title" className="text-[17px] font-semibold">
              {title}
            </h2>
            {description && <p className="text-[13px] text-fg-muted">{description}</p>}
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="rounded-lg p-1 text-fg-muted hover:bg-subtle hover:text-fg">
            <CloseIcon />
          </button>
        </header>
        {children}
      </div>
    </dialog>
  )
}
