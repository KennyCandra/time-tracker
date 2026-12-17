import type { ReactNode } from 'react'

/** Horizontally scrollable table with the shared `.data-table` styling (see index.css). */
export function Table({ minWidth, caption, children }: { minWidth: number; caption: string; children: ReactNode }) {
  return (
    <div className="overflow-x-auto">
      <table className="data-table" style={{ minWidth }}>
        <caption className="sr-only">{caption}</caption>
        {children}
      </table>
    </div>
  )
}

/** A full-width row for loading, empty and error states. */
export function TableMessage({ colSpan, children }: { colSpan: number; children: ReactNode }) {
  return (
    <tr>
      <td colSpan={colSpan} className="py-10 text-center text-fg-muted">
        {children}
      </td>
    </tr>
  )
}
