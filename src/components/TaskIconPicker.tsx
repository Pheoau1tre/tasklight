import { useState } from 'react'
import { cx } from '../lib/cx'
import { Icon } from './Icon'
import { TaskLogo } from './TaskIcon'
import { TASK_ICONS, findTaskIcon } from './taskIcons'

interface TaskIconPickerProps {
  value: string | null
  onChange: (value: string | null) => void
}

export function TaskIconPicker({ value, onChange }: TaskIconPickerProps) {
  const [open, setOpen] = useState(false)
  const current = findTaskIcon(value)

  return (
    <div>
      <span className="text-xs font-medium uppercase tracking-wider text-faint">
        Icon
      </span>

      <div className="mt-1.5 flex flex-wrap items-center gap-2">
        <span className="grid size-8 place-items-center rounded-control border border-line bg-canvas text-accent">
          {current ? (
            <TaskLogo id={value} className="size-4" />
          ) : (
            <Icon name="spark" className="size-4 text-faint" />
          )}
        </span>

        <button
          type="button"
          aria-expanded={open}
          onClick={() => setOpen((state) => !state)}
          className="h-8 rounded-control border border-line px-2.5 text-xs text-muted transition-colors hover:border-line-strong hover:text-ink"
        >
          {current ? current.label : 'Choose icon'}
        </button>

        {value && (
          <button
            type="button"
            onClick={() => onChange(null)}
            className="h-8 rounded-control px-1.5 text-xs text-faint transition-colors hover:bg-hover hover:text-ink"
          >
            Clear
          </button>
        )}
      </div>

      {open && (
        <div className="mt-2 grid max-h-44 grid-cols-8 gap-1 overflow-y-auto rounded-control border border-line bg-canvas p-2 sm:grid-cols-10">
          {TASK_ICONS.map((preset) => {
            const Glyph = preset.icon
            const active = value === preset.id
            return (
              <button
                key={preset.id}
                type="button"
                aria-pressed={active}
                aria-label={`Use ${preset.label} icon`}
                title={preset.label}
                onClick={() => {
                  onChange(preset.id)
                  setOpen(false)
                }}
                className={cx(
                  'grid size-8 place-items-center rounded-md border transition-colors',
                  active
                    ? 'border-accent bg-accent/10 text-accent'
                    : 'border-transparent text-muted hover:bg-hover hover:text-ink',
                )}
              >
                <Glyph className="size-4" strokeWidth={1.75} aria-hidden="true" />
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}
