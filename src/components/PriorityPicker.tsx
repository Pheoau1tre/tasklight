import { PRIORITY_LABEL, type Priority } from '../types'
import { cx } from '../lib/cx'

const PRIORITIES: Priority[] = ['low', 'medium', 'high']

const DOT: Record<Priority, string> = {
  low: 'bg-low',
  medium: 'bg-medium',
  high: 'bg-high',
}

interface PriorityPickerProps {
  value: Priority
  onChange: (priority: Priority) => void
  label?: string
}

export function PriorityPicker({ value, onChange, label = 'Priority' }: PriorityPickerProps) {
  return (
    <div
      role="group"
      aria-label={label}
      className="inline-flex items-center gap-0.5 rounded-control border border-line bg-canvas/60 p-0.5"
    >
      {PRIORITIES.map((priority) => {
        const active = value === priority
        return (
          <button
            key={priority}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(priority)}
            className={cx(
              'flex h-7 items-center gap-1.5 rounded-[7px] px-2 text-xs transition-colors',
              active
                ? 'bg-raised text-ink shadow-sm'
                : 'text-faint hover:text-muted',
            )}
          >
            <span className={cx('size-1.5 rounded-full', DOT[priority])} aria-hidden="true" />
            {PRIORITY_LABEL[priority]}
          </button>
        )
      })}
    </div>
  )
}
