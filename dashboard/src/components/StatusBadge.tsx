import type { EntryStatus } from '../types'

type StatusBadgeProps = {
  status: EntryStatus
}

// Full class names are written out so Tailwind can find them.
const STYLES: Record<EntryStatus, { label: string; pill: string; dot: string }> = {
  pending: {
    label: 'Pending',
    pill: 'border-warning/60 bg-warning-soft text-warning',
    dot: 'bg-warning',
  },
  approved: {
    label: 'Approved',
    pill: 'border-success/60 bg-success-soft text-success',
    dot: 'bg-success',
  },
  corrected: {
    label: 'Corrected',
    pill: 'border-info/60 bg-primary-soft text-info',
    dot: 'bg-info',
  },
}

// Small colored pill that shows the review status of a time entry.
export function StatusBadge({ status }: StatusBadgeProps) {
  const style = STYLES[status]

  return (
    <span
      className={`inline-flex items-center gap-1.5 self-start whitespace-nowrap rounded-full border px-3 py-1 text-xs font-medium leading-4 ${style.pill}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${style.dot}`} />
      {style.label}
    </span>
  )
}