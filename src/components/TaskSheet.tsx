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
import type { Recurrence, Task, TaskFields } from '../types'
import { BioField } from './BioField'
import { Icon } from './Icon'
import { PriorityPicker } from './PriorityPicker'

interface TaskSheetProps {
  mode: 'create' | 'edit'
  task?: Task
  initialDueDate?: string | null
  onClose: () => void
  onCreate?: (fields: TaskFields) => void
  onAutosave?: (fields: TaskFields) => void
  onAddComment?: (body: string) => void
  onDelete?: (id: string) => void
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

export function TaskSheet({
  mode,
  task,
  initialDueDate,
  onClose,
  onCreate,
  onAutosave,
  onAddComment,
  onDelete,
}: TaskSheetProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const fieldId = useId()
  const creating = mode === 'create'
  const [draft, setDraft] = useState<TaskFields>(() => ({
    title: task?.title ?? '',
    priority: task?.priority ?? 'medium',
    dueDate: task?.dueDate ?? initialDueDate ?? null,
    tags: task?.tags ?? [],
    recurrence: task?.recurrence ?? 'none',
    bio: task?.bio ?? '',
  }))
  const [tagsText, setTagsText] = useState(task?.tags.join(', ') ?? '')
  const [commentDraft, setCommentDraft] = useState('')
  const [tab, setTab] = useState<Tab>('details')
  const [confirmDelete, setConfirmDelete] = useState(false)
  const dirty = useRef(false)
  const comments = task?.comments ?? []

  useEffect(() => {
    const dialog = dialogRef.current
    if (dialog && !dialog.open) dialog.showModal()
  }, [])

  useEffect(() => {
    if (creating || !dirty.current || !draft.title.trim()) return
    const timer = window.setTimeout(() => {
      dirty.current = false
      onAutosave?.({ ...draft, tags: normalizeTags(tagsText) })
    }, 450)
    return () => window.clearTimeout(timer)
  }, [creating, draft, tagsText, onAutosave])

  function fields(): TaskFields {
    return { ...draft, tags: normalizeTags(tagsText) }
  }

  function patch(partial: Partial<TaskFields>) {
    dirty.current = true
    setDraft((current) => ({ ...current, ...partial }))
  }

  function flush() {
    if (creating || !dirty.current || !draft.title.trim()) return
    dirty.current = false
    onAutosave?.(fields())
  }

  function close() {
    flush()
    dialogRef.current?.close()
  }

  function closeWithoutSave() {
    dirty.current = false
    dialogRef.current?.close()
  }

  function handleDelete() {
    if (!task || !onDelete) return
    onDelete(task.id)
    closeWithoutSave()
  }

  function handleBackdropClick(event: MouseEvent<HTMLDialogElement>) {
    if (event.target === event.currentTarget) close()
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (creating) {
      if (!draft.title.trim()) return
      onCreate?.(fields())
    }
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
      className="task-sheet fixed inset-y-0 right-0 left-auto m-0 h-dvh max-h-dvh w-full max-w-none overflow-y-auto rounded-none border-0 border-l border-line bg-surface p-0 text-ink shadow-pop backdrop:bg-[#040507]/70 backdrop:backdrop-blur-sm sm:w-[min(92vw,30rem)]"
    >
      <form onSubmit={handleSubmit} className="flex min-h-full flex-col">
        <div className="flex items-start justify-between gap-3 border-b border-line px-5 py-4">
          <div>
            <h2 id={`${fieldId}-heading`} className="text-base font-semibold tracking-tight">
              {creating ? 'New task' : 'Task details'}
            </h2>
            <p className="mt-0.5 text-[11px] text-faint">
              {creating ? 'Add the essentials, then refine later.' : 'Changes save automatically.'}
            </p>
          </div>
          <button
            type="button"
            onClick={close}
            aria-label="Close task details"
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
                  onClick={() => setTab(item)}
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
                value={draft.title}
                onChange={(event) => patch({ title: event.target.value })}
                maxLength={200}
                autoFocus
                className="h-10 w-full rounded-control border border-line bg-canvas px-3 text-[15px] text-ink outline-none transition-colors focus:border-accent/60"
              />
            </div>

            <div>
              <span className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-faint">
                Priority
              </span>
              <PriorityPicker
                value={draft.priority}
                onChange={(priority) => patch({ priority })}
              />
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
                    value={draft.dueDate ?? ''}
                    onChange={(event) => {
                      const value = event.target.value
                      patch({
                        dueDate: value || null,
                        recurrence: value ? draft.recurrence : 'none',
                      })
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
                    value={draft.recurrence}
                    disabled={!draft.dueDate}
                    onChange={(event) =>
                      patch({ recurrence: event.target.value as Recurrence })
                    }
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
                  value={tagsText}
                  onChange={(event) => {
                    dirty.current = true
                    setTagsText(event.target.value)
                  }}
                  placeholder="work, home"
                  className="h-full w-full bg-transparent text-sm text-ink outline-none placeholder:text-faint"
                />
              </div>
            </div>

            <BioField value={draft.bio} onChange={(bio) => patch({ bio })} />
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

        <div className="mt-auto border-t border-line px-5 py-3.5">
          {creating ? (
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={close}
                className="h-9 rounded-control px-3 text-sm text-muted transition-colors hover:bg-hover hover:text-ink"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={!draft.title.trim()}
                className="h-9 rounded-control bg-accent px-4 text-sm font-semibold text-accent-ink transition-colors hover:bg-accent-strong disabled:cursor-not-allowed disabled:bg-line-strong disabled:text-faint"
              >
                Add task
              </button>
            </div>
          ) : confirmDelete ? (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="max-w-60 text-xs leading-relaxed text-muted">
                Delete this task? It can be undone from the toast.
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmDelete(false)}
                  className="h-9 rounded-control px-3 text-sm text-muted transition-colors hover:bg-hover hover:text-ink"
                >
                  Keep task
                </button>
                <button
                  type="button"
                  onClick={handleDelete}
                  className="h-9 rounded-control bg-danger px-3 text-sm font-semibold text-canvas transition-opacity hover:opacity-90"
                >
                  Delete
                </button>
              </div>
            </div>
          ) : (
            <div
              className={cx(
                'flex items-center gap-2',
                onDelete ? 'justify-between' : 'justify-end',
              )}
            >
              {onDelete && (
                <button
                  type="button"
                  onClick={() => setConfirmDelete(true)}
                  className="h-9 rounded-control px-3 text-sm text-danger transition-colors hover:bg-danger/10"
                >
                  Delete
                </button>
              )}
              <button
                type="button"
                onClick={close}
                className="h-9 rounded-control bg-accent px-4 text-sm font-semibold text-accent-ink transition-colors hover:bg-accent-strong"
              >
                Done
              </button>
            </div>
          )}
        </div>
      </form>
    </dialog>
  )
}
