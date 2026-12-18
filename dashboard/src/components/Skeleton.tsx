/** A pulsing grey block standing in for content that is still loading. Size it with `className`. */
export function Skeleton({ className = '' }: { className?: string }) {
  return <span aria-hidden className={`block rounded-md bg-line motion-safe:animate-pulse ${className}`} />
}

/** Placeholder rows for a table whose data is still loading. */
export function TableSkeleton({ columns, rows = 8, rowClassName = 'h-5' }: { columns: number; rows?: number; rowClassName?: string }) {
  return Array.from({ length: rows }, (_, row) => (
    <tr key={row}>
      {Array.from({ length: columns }, (_, column) => (
        <td key={column}>
          <Skeleton className={`${rowClassName} ${column === 0 ? 'w-full' : 'w-4/5'}`} />
          {row === 0 && column === 0 && <span className="sr-only">Loading…</span>}
        </td>
      ))}
    </tr>
  ))
}
