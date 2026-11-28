import { useEffect, useId, useRef, useState, type FormEvent, type MouseEvent } from 'react'
import { normalizeTags } from '../lib/tasks'
import type { Priority, Recurrence, Task, TaskFields } from '../types'
import { Icon } from './Icon'
import { PriorityPicker } from './PriorityPicker'

interface TaskFormDialogProps {
  mode: 'create' | 'edit'
  task?: Task
  initialDueDate?: string | null
  onClose: () => void
  onSubmit: (fields: TaskFields) => void
}

const RECURRENCE_OPTIONS: Array<{ value: Recurrence; label: string }> = [
  { value: 'none', label: 'No repeat' },
  { value: 'daily', label: 'Daily' },
  { value: 'weekly', label: 'Weekly' },
  { value: 'monthly', label: 'Monthly' },
]

export function TaskFormDialog({
  mode,
  task,
  initialDueDate,
  onClose,
  onSubmit,
}: TaskFormDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const fieldId = useId()
  const [title, setTitle] = useState(task?.title ?? '')
  const [priority, setPriority] = useState<Priority>(task?.priority ?? 'medium')
  const [dueDate, setDueDate] = useState(task?.dueDate ?? initialDueDate ?? '')
  const [recurrence, setRecurrence] = useState<Recurrence>(task?.recurrence ?? 'none')
  const [tags, setTags] = useState(task?.tags.join(', ') ?? '')
  const creating = mode === 'create'

  useEffect(() => {
    const dialog = dialogRef.current
    if (dialog && !dialog.open) dialog.showModal()
  }, [])

  function close() {
    dialogRef.current?.close()
  }

  function handleBackdropClick(event: MouseEvent<HTMLDialogElement>) {
    if (event.target === event.currentTarget) close()
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!title.trim()) return
    onSubmit({
      title,
      priority,
      dueDate: dueDate || null,
      tags: normalizeTags(tags),
      recurrence: dueDate ? recurrence : 'none',
    })
    close()
  }

  return (
    <dialog
      ref={dialogRef}
      onClose={onClose}
      onCancel={(event) => {
        event.preventDefault()
        close()
      }}
      onClick={handleBackdropClick}
      aria-labelledby={`${fieldId}-heading`}
      className="m-auto max-h-[88dvh] w-[min(94vw,34rem)] overflow-y-auto rounded-2xl border border-line bg-surface p-0 text-ink shadow-pop backdrop:bg-[#040507]/75 backdrop:backdrop-blur-[3px]"
    >
      <form onSubmit={handleSubmit}>
        <div className="flex items-center justify-between gap-4 px-5 pb-1 pt-4">
          <h2 id={`${fieldId}-heading`} className="text-base font-semibold tracking-tight">
            {creating ? 'New task' : 'Edit task'}
          </h2>
          <button
            type="button"
            onClick={close}
            aria-label="Close editor"
            className="grid size-8 place-items-center rounded-md text-faint transition-colors hover:bg-hover hover:text-ink"
          >
            <Icon name="x" className="size-4" />
          </button>
        </div>

        <div className="space-y-4 px-5 py-4">
          <div>
            <label
              htmlFor={`${fieldId}-title`}
              className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-faint"
            >
              Task
            </label>
            <input
              id={`${fieldId}-title`}
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              maxLength={200}
              autoFocus
              className="h-10 w-full rounded-control border border-line bg-canvas px-3 text-[15px] text-ink outline-none transition-colors focus:border-accent/60"
            />
          </div>

          <div>
            <span className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-faint">
              Priority
            </span>
            <PriorityPicker value={priority} onChange={setPriority} />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor={`${fieldId}-due`}
                className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-faint"
              >
                Due date
              </label>
              <div className="flex h-10 items-center gap-2 rounded-control border border-line bg-canvas px-2.5 transition-colors focus-within:border-accent/60">
                <Icon name="calendar" className="size-4 shrink-0 text-faint" />
                <input
                  id={`${fieldId}-due`}
                  type="date"
                  value={dueDate}
                  onChange={(event) => {
                    const value = event.target.value
                    setDueDate(value)
                    if (!value) setRecurrence('none')
                  }}
                  className="h-full w-full bg-transparent text-sm text-ink outline-none [&::-webkit-calendar-picker-indicator]:opacity-60"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor={`${fieldId}-repeat`}
                className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-faint"
              >
                Repeat
              </label>
              <div className="flex h-10 items-center gap-2 rounded-control border border-line bg-canvas px-2.5 transition-colors focus-within:border-accent/60">
                <Icon name="repeat" className="size-4 shrink-0 text-faint" />
                <select
                  id={`${fieldId}-repeat`}
                  value={recurrence}
                  disabled={!dueDate}
                  onChange={(event) => setRecurrence(event.target.value as Recurrence)}
                  className="h-full w-full bg-transparent text-sm text-ink outline-none disabled:cursor-not-allowed disabled:opacity-45"
                >
                  {RECURRENCE_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value} className="bg-raised">
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          <div>
            <label
              htmlFor={`${fieldId}-tags`}
              className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-faint"
            >
              Tags
            </label>
            <div className="flex h-10 items-center gap-2 rounded-control border border-line bg-canvas px-2.5 transition-colors focus-within:border-accent/60">
              <Icon name="tag" className="size-4 shrink-0 text-faint" />
              <input
                id={`${fieldId}-tags`}
                value={tags}
                onChange={(event) => setTags(event.target.value)}
                placeholder="work, home"
                className="h-full w-full bg-transparent text-sm text-ink outline-none placeholder:text-faint"
              />
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-line px-5 py-3.5">
          <button
            type="button"
            onClick={close}
            className="h-9 rounded-control px-3 text-sm text-muted transition-colors hover:bg-hover hover:text-ink"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={!title.trim()}
            className="h-9 rounded-control bg-accent px-4 text-sm font-semibold text-accent-ink transition-colors hover:bg-accent-strong disabled:cursor-not-allowed disabled:bg-line-strong disabled:text-faint"
          >
            {creating ? 'Add task' : 'Save changes'}
          </button>
        </div>
      </form>
    </dialog>
  )
}
