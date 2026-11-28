import { useState, type FormEvent, type RefObject } from 'react'
import { cx } from '../lib/cx'
import { normalizeTags } from '../lib/tasks'
import type { Priority, Recurrence, TaskFields } from '../types'
import { BioField } from './BioField'
import { Icon } from './Icon'
import { PriorityPicker } from './PriorityPicker'
import { TaskIconPicker } from './TaskIconPicker'

interface ComposerProps {
  onAdd: (fields: TaskFields) => void
  titleRef: RefObject<HTMLInputElement | null>
}

const RECURRENCE_OPTIONS: Array<{ value: Recurrence; label: string }> = [
  { value: 'none', label: 'No repeat' },
  { value: 'daily', label: 'Daily' },
  { value: 'weekly', label: 'Weekly' },
  { value: 'monthly', label: 'Monthly' },
]

export function Composer({ onAdd, titleRef }: ComposerProps) {
  const [title, setTitle] = useState('')
  const [priority, setPriority] = useState<Priority>('medium')
  const [dueDate, setDueDate] = useState('')
  const [recurrence, setRecurrence] = useState<Recurrence>('none')
  const [tags, setTags] = useState('')
  const [bio, setBio] = useState('')
  const [icon, setIcon] = useState<string | null>(null)
  const [detailsOpen, setDetailsOpen] = useState(false)

  const canSubmit = title.trim().length > 0

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!canSubmit) return
    onAdd({
      title,
      priority,
      dueDate: dueDate || null,
      tags: normalizeTags(tags),
      recurrence: dueDate ? recurrence : 'none',
      bio,
      icon,
    })
    setTitle('')
    setTags('')
    setBio('')
    setIcon(null)
    setDetailsOpen(false)
    titleRef.current?.focus()
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-card border border-line bg-surface shadow-lift transition-colors focus-within:border-accent/40"
    >
      <div className="flex items-center gap-2 px-3 pt-3">
        <input
          ref={titleRef}
          id="new-task"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          maxLength={200}
          placeholder="What needs doing?"
          aria-label="New task title"
          autoComplete="off"
          className="h-10 min-w-0 flex-1 bg-transparent px-1.5 text-[15px] text-ink outline-none placeholder:text-faint"
        />
        <button
          type="submit"
          disabled={!canSubmit}
          className="flex h-9 shrink-0 items-center gap-1.5 rounded-control bg-accent px-3.5 text-sm font-semibold text-accent-ink transition-colors hover:bg-accent-strong active:translate-y-px disabled:cursor-not-allowed disabled:bg-line-strong disabled:text-faint"
        >
          <Icon name="plus" className="size-3.5" strokeWidth={2.25} />
          Add
        </button>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-line/70 px-3 py-2.5">
        <PriorityPicker value={priority} onChange={setPriority} />

        <div className="flex h-8 items-center gap-1.5 rounded-control border border-line bg-canvas/60 pl-2 pr-1 transition-colors focus-within:border-accent/50">
          <Icon name="calendar" className="size-3.5 shrink-0 text-faint" />
          <input
            type="date"
            value={dueDate}
            onChange={(event) => {
              const value = event.target.value
              setDueDate(value)
              if (!value) setRecurrence('none')
            }}
            aria-label="Due date"
            className="h-full bg-transparent text-xs text-muted outline-none [&::-webkit-calendar-picker-indicator]:opacity-60"
          />
          {dueDate && (
            <button
              type="button"
              onClick={() => {
                setDueDate('')
                setRecurrence('none')
              }}
              aria-label="Clear due date"
              className="grid size-6 shrink-0 place-items-center rounded-md text-faint transition-colors hover:bg-hover hover:text-ink"
            >
              <Icon name="x" className="size-3" />
            </button>
          )}
        </div>

        <div className="flex h-8 items-center gap-1.5 rounded-control border border-line bg-canvas/60 pl-2 pr-1.5 transition-colors focus-within:border-accent/50">
          <Icon name="repeat" className="size-3.5 shrink-0 text-faint" />
          <select
            value={recurrence}
            onChange={(event) => setRecurrence(event.target.value as Recurrence)}
            disabled={!dueDate}
            aria-label="Repeat schedule"
            title={dueDate ? undefined : 'Add a due date to repeat this task'}
            className="h-full bg-transparent text-xs text-muted outline-none disabled:cursor-not-allowed disabled:opacity-45"
          >
            {RECURRENCE_OPTIONS.map((option) => (
              <option key={option.value} value={option.value} className="bg-raised">
                {option.label}
              </option>
            ))}
          </select>
        </div>

        <div className="flex h-8 min-w-40 flex-1 items-center gap-1.5 rounded-control border border-line bg-canvas/60 px-2 transition-colors focus-within:border-accent/50">
          <Icon name="tag" className="size-3.5 shrink-0 text-faint" />
          <input
            value={tags}
            onChange={(event) => setTags(event.target.value)}
            placeholder="Tags, comma separated"
            aria-label="Tags, comma separated"
            autoComplete="off"
            className="h-full w-full min-w-0 bg-transparent text-xs text-muted outline-none placeholder:text-faint"
          />
        </div>

        <button
          type="button"
          aria-expanded={detailsOpen}
          onClick={() => setDetailsOpen((open) => !open)}
          className={cx(
            'flex h-8 items-center gap-1.5 rounded-control border px-2.5 text-xs transition-colors',
            detailsOpen
              ? 'border-accent/40 bg-accent/10 text-accent'
              : 'border-line bg-canvas/60 text-muted hover:border-line-strong hover:text-ink',
          )}
        >
          <Icon name="spark" className="size-3.5" />
          Bio &amp; icon
        </button>
      </div>

      {detailsOpen && (
        <div className="space-y-3 border-t border-line/70 px-3 py-3">
          <BioField value={bio} onChange={setBio} />
          <TaskIconPicker value={icon} onChange={setIcon} />
        </div>
      )}
    </form>
  )
}
