import type { CopyWeekResult } from '../../api/hooks'
import { Button } from '../../components/Button'
import { FormError } from '../../components/Form'
import { Modal } from '../../components/Modal'
import { formatDate, formatDayRange, formatTimeRange } from '../../lib/format'

/** Reports what "Copy last week" did: how many shifts were created and which ones clashed, with the API's reason. */
export function CopyWeekDialog({ result, onClose }: { result: CopyWeekResult; onClose(): void }) {
  const source = formatDayRange(result.sourceFrom, result.sourceTo)

  return (
    <Modal title="Copy last week" description={`From ${source}`} onClose={onClose}>
      {result.attempted === 0 ? (
        <p className="text-sm">Last week has no active shifts to copy.</p>
      ) : (
        <p className="text-sm">
          Created <strong className="num">{result.created}</strong> of <span className="num">{result.attempted}</span> shifts.
          {result.clashes.length > 0 && ` ${result.clashes.length} could not be copied:`}
        </p>
      )}

      {result.clashes.length > 0 && (
        <ul className="flex max-h-72 flex-col gap-2 overflow-y-auto">
          {result.clashes.map(({ userId, userName, plannedStart, plannedEnd, message }) => (
            <li key={userId + plannedStart} className="flex flex-col gap-1.5">
              <span className="text-sm font-semibold">
                {userName} · {formatDate(plannedStart)}, {formatTimeRange(plannedStart, plannedEnd)}
              </span>
              <FormError>{message}</FormError>
            </li>
          ))}
        </ul>
      )}

      <div className="flex justify-end">
        <Button variant="primary" onClick={onClose}>
          Done
        </Button>
      </div>
    </Modal>
  )
}
