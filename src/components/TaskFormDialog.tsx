import {
  useEffect,
  useId,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
  type MouseEvent,
} from 'react'
import { cx } from '../lib/cx'
import { normalizeTags } from '../lib/tasks'
import type { Priority, Recurrence, Task, TaskFields } from '../types'
import { BioField } from './BioField'
import { Icon } from './Icon'
import { PriorityPicker } from './PriorityPicker'

interface TaskFormDialogProps {
  mode: 'create' | 'edit'
  task?: Task
  initialDueDate?: string | null
  onClose: () => void
  onSubmit: (fields: TaskFields) => void
  onAddComment?: (body: string) => void
}

const COMMENT_TIME = new Intl.DateTimeFormat('en', {
  month: 'short',
  day: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
})

function formatCommentTime(iso: string): string {
  const date = new Date(iso)
  return Number.isNaN(date.getTime()) ? '' : COMMENT_TIME.format(date)
}

const RECURRENCE_OPTIONS: Array<{ value: Recurrence; label: string }> = [
  { value: 'none', label: 'No repeat' },
  { value: 'daily', label: 'Daily' },
  { value: 'weekly', label: 'Weekly' },
  { value: 'monthly', label: 'Monthly' },
]

type Tab = 'details' | 'comments'

export function TaskFormDialog({
  mode,
  task,
  initialDueDate,
  onClose,
  onSubmit,
  onAddComment,
}: TaskFormDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const fieldId = useId()
  const [title, setTitle] = useState(task?.title ?? '')
  const [priority, setPriority] = useState<Priority>(task?.priority ?? 'medium')
  const [dueDate, setDueDate] = useState(task?.dueDate ?? initialDueDate ?? '')
  const [recurrence, setRecurrence] = useState<Recurrence>(task?.recurrence ?? 'none')
  const [tags, setTags] = useState(task?.tags.join(', ') ?? '')
  const [bio, setBio] = useState(task?.bio ?? '')
  const [commentDraft, setCommentDraft] = useState('')
  const [tab, setTab] = useState<Tab>('details')
  const creating = mode === 'create'
  const comments = task?.comments ?? []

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
      bio,
    })
    close()
  }

  function handleAddComment() {
    const body = commentDraft.trim()
    if (!body || !onAddComment) return
    onAddComment(body)
    setCommentDraft('')
  }

  function handleTabKey(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
    event.preventDefault()
    const next: Tab = tab === 'details' ? 'comments' : 'details'
    setTab(next)
    window.requestAnimationFrame(() =>
      document.getElementById(`${fieldId}-tab-${next}`)?.focus(),
    )
  }

  const toggleTab = (next: Tab) => setTab(next)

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
      className="m-auto max-h-[90dvh] w-[min(94vw,34rem)] overflow-y-auto rounded-2xl border border-line bg-surface p-0 text-ink shadow-pop backdrop:bg-[#040507]/75 backdrop:backdrop-blur-[3px]"
    >
      <form onSubmit={handleSubmit}>
        <div className="flex items-center justify-between gap-4 px-5 pb-3 pt-4">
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

        {!creating && (
          <div
            role="tablist"
            aria-label="Task sections"
            onKeyDown={handleTabKey}
            className="flex gap-1 border-b border-line px-5"
          >
            {(['details', 'comments'] as const).map((item) => {
              const active = tab === item
              const label =
                item === 'comments' && comments.length > 0
                  ? `Comments (${comments.length})`
                  : item === 'comments'
                    ? 'Comments'
                    : 'Details'
              return (
                <button
                  key={item}
                  id={`${fieldId}-tab-${item}`}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  aria-controls={`${fieldId}-panel-${item}`}
                  tabIndex={active ? 0 : -1}
                  onClick={() => toggleTab(item)}
                  className={cx(
                    'relative h-9 px-2.5 text-xs transition-colors',
                    active ? 'text-ink' : 'text-faint hover:text-muted',
                  )}
                >
                  {label}
                  <span
                    aria-hidden="true"
                    className={cx(
                      'absolute inset-x-0 -bottom-px h-0.5 rounded-full',
                      active ? 'bg-accent' : 'bg-transparent',
                    )}
                  />
                </button>
              )
            })}
          </div>
        )}

        {(creating || tab === 'details') && (
          <div
            id={`${fieldId}-panel-details`}
            role={creating ? undefined : 'tabpanel'}
            aria-labelledby={creating ? undefined : `${fieldId}-tab-details`}
            className="space-y-4 px-5 py-4"
          >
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

            <BioField value={bio} onChange={setBio} />
          </div>
        )}

        {!creating && tab === 'comments' && (
          <div
            id={`${fieldId}-panel-comments`}
            role="tabpanel"
            aria-labelledby={`${fieldId}-tab-comments`}
            className="px-5 py-4"
          >
            {comments.length === 0 ? (
              <p className="py-4 text-center text-xs text-faint">
                No comments yet. Notes stay attached to this task.
              </p>
            ) : (
              <ul className="space-y-2">
                {comments.map((entry) => (
                  <li
                    key={entry.id}
                    className="rounded-control border border-line bg-canvas/50 px-2.5 py-2"
                  >
                    <p className="whitespace-pre-wrap break-words text-[13px] leading-relaxed text-ink">
                      {entry.body}
                    </p>
                    <p className="mt-1 text-[10px] text-faint">
                      {formatCommentTime(entry.createdAt)}
                    </p>
                  </li>
                ))}
              </ul>
            )}

            {onAddComment && (
              <div className="mt-3 flex items-end gap-2">
                <textarea
                  value={commentDraft}
                  onChange={(event) => setCommentDraft(event.target.value)}
                  rows={3}
                  maxLength={2000}
                  placeholder="Add a comment…"
                  aria-label="New comment"
                  className="min-h-20 w-full flex-1 resize-y rounded-control border border-line bg-canvas px-2.5 py-2 text-sm text-ink outline-none transition-colors placeholder:text-faint focus:border-accent/60"
                />
                <button
                  type="button"
                  onClick={handleAddComment}
                  disabled={!commentDraft.trim()}
                  className="h-8 shrink-0 rounded-control bg-accent px-3 text-xs font-semibold text-accent-ink transition-colors hover:bg-accent-strong disabled:cursor-not-allowed disabled:bg-line-strong disabled:text-faint"
                >
                  Post
                </button>
              </div>
            )}
          </div>
        )}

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
