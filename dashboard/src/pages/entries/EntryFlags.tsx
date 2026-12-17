import type { TimeEntry } from '../../api/types'
import { Badge } from '../../components/Badge'
import { formatDuration } from '../../lib/format'

/** Flags straight from the server's metrics: late, overtime, unscheduled and correction status. */
export function EntryFlags({ entry }: { entry: TimeEntry }) {
  const { lateMinutes, overtimeMinutes } = entry.metrics
  const flags = [
    lateMinutes > 0 && (
      <Badge key="late" tone="danger">
        Late {formatDuration(lateMinutes)}
      </Badge>
    ),
    overtimeMinutes > 0 && (
      <Badge key="overtime" tone="overtime">
        +{formatDuration(overtimeMinutes)} OT
      </Badge>
    ),
    entry.unscheduled && (
      <Badge key="unscheduled" tone="unscheduled">
        Unscheduled
      </Badge>
    ),
    entry.status === 'corrected' && (
      <Badge key="corrected" tone="primary" title={entry.correctionNote ?? undefined}>
        Corrected
      </Badge>
    ),
  ].filter(Boolean)

  return flags.length > 0 ? <div className="flex flex-wrap gap-1.5">{flags}</div> : <span className="text-xs text-fg-muted">—</span>
}
