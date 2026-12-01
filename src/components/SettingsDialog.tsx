import { useEffect, useRef, useState, type ChangeEvent, type MouseEvent } from 'react'
import { todayISO } from '../lib/date'
import { isTaskEvent } from '../lib/events'
import { isTask } from '../lib/tasks'
import type { Task, TaskEvent } from '../types'
import { Icon } from './Icon'

interface SettingsDialogProps {
  tasks: Task[]
  events: TaskEvent[]
  saving: boolean
  lastSavedAt: number | null
  onImport: (tasks: Task[], events?: TaskEvent[]) => void
  onClose: () => void
}

interface Backup {
  tasks: Task[]
  events: TaskEvent[]
}

const IS_MAC =
  typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.userAgent)
const MOD_LABEL = IS_MAC ? '⌘' : 'Ctrl'

function parseBackup(raw: string): Backup | null {
  try {
    const parsed: unknown = JSON.parse(raw)
    const container =
      parsed && typeof parsed === 'object' && !Array.isArray(parsed)
        ? (parsed as { tasks?: unknown; events?: unknown })
        : null
    const candidates = Array.isArray(parsed)
      ? parsed
      : container && Array.isArray(container.tasks)
        ? container.tasks
        : null
    if (!candidates) return null

    const tasks = candidates
      .filter(isTask)
      .map((task) => ({ ...task, bio: task.bio ?? '', comments: task.comments ?? [] }))
    if (tasks.length === 0) return null
    const events =
      container && Array.isArray(container.events)
        ? container.events.filter(isTaskEvent)
        : []
    return { tasks, events }
  } catch {
    return null
  }
}

export function SettingsDialog({
  tasks,
  events,
  saving,
  lastSavedAt,
  onImport,
  onClose,
}: SettingsDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const fileRef = useRef<HTMLInputElement>(null)
  const [pending, setPending] = useState<Backup | null>(null)
  const [error, setError] = useState<string | null>(null)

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

  function handleExport() {
    const payload = {
      app: 'tasklight',
      version: 2,
      exportedAt: new Date().toISOString(),
      tasks,
      events,
    }
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `tasklight-${todayISO()}.json`
    document.body.appendChild(link)
    link.click()
    link.remove()
    window.setTimeout(() => URL.revokeObjectURL(url), 0)
  }

  async function handleFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    setError(null)
    const parsed = parseBackup(await file.text())
    if (!parsed) {
      setPending(null)
      setError('That file does not contain valid tasklight tasks.')
      return
    }
    setPending(parsed)
  }

  const status = saving ? 'Saving…' : lastSavedAt ? 'Saved locally' : 'Local only'

  return (
    <dialog
      ref={dialogRef}
      onClose={onClose}
      onCancel={(event) => {
        event.preventDefault()
        close()
      }}
      onClick={handleBackdropClick}
      aria-labelledby="settings-title"
      className="m-auto max-h-[90dvh] w-[min(94vw,32rem)] overflow-y-auto rounded-2xl border border-line bg-surface p-0 text-ink shadow-pop backdrop:bg-[#040507]/75 backdrop:backdrop-blur-[3px] [animation:pop_180ms_ease-out]"
    >
      <div className="flex items-start justify-between gap-3 border-b border-line px-5 py-4">
        <div>
          <h2 id="settings-title" className="text-base font-semibold tracking-tight">
            Settings
          </h2>
          <p className="mt-0.5 text-[11px] text-faint">{status} · no account, no sync</p>
        </div>
        <button
          type="button"
          onClick={close}
          aria-label="Close settings"
          className="grid size-8 place-items-center rounded-md text-faint transition-colors hover:bg-hover hover:text-ink"
        >
          <Icon name="x" className="size-4" />
        </button>
      </div>

      <div className="space-y-6 px-5 py-5">
        <section>
          <h3 className="text-xs font-medium uppercase tracking-wider text-faint">
            Data
          </h3>
          <p className="mt-1.5 text-xs leading-relaxed text-muted">
            Tasks and their completion history live in this browser. Export a JSON
            backup, or restore one on any browser.
          </p>

          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleExport}
              className="h-9 rounded-control border border-line-strong px-3 text-xs font-medium text-ink transition-colors hover:bg-hover"
            >
              Export backup
            </button>
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="h-9 rounded-control border border-line px-3 text-xs text-muted transition-colors hover:border-line-strong hover:text-ink"
            >
              Import backup
            </button>
            <input
              ref={fileRef}
              type="file"
              accept="application/json,.json"
              onChange={(event) => void handleFile(event)}
              className="sr-only"
            />
          </div>

          {error && (
            <p role="alert" className="mt-2 text-xs text-danger">
              {error}
            </p>
          )}

          {pending && (
            <div className="mt-3 rounded-control border border-danger/30 bg-danger/5 p-3">
              <p className="text-xs text-ink">
                Replace {tasks.length} current {tasks.length === 1 ? 'task' : 'tasks'} with{' '}
                {pending.tasks.length} imported{' '}
                {pending.tasks.length === 1 ? 'task' : 'tasks'}?
              </p>
              <p className="mt-1 text-[11px] text-muted">
                This overwrites everything currently stored in this browser.
                {pending.events.length > 0
                  ? ` It also restores ${pending.events.length} history ${pending.events.length === 1 ? 'event' : 'events'} for analytics.`
                  : ' Analytics history will be rebuilt from the imported tasks.'}{' '}
                Undo is available afterwards.
              </p>
              <div className="mt-2.5 flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onImport(pending.tasks, pending.events)
                    close()
                  }}
                  className="h-8 rounded-control bg-danger px-3 text-xs font-semibold text-canvas transition-opacity hover:opacity-90"
                >
                  Replace tasks
                </button>
                <button
                  type="button"
                  onClick={() => setPending(null)}
                  className="h-8 rounded-control px-2 text-xs text-muted transition-colors hover:bg-hover hover:text-ink"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}
        </section>

        <section>
          <h3 className="text-xs font-medium uppercase tracking-wider text-faint">
            Shortcuts
          </h3>
          <dl className="mt-2 space-y-1.5 text-xs">
            {[
              ['New task', 'N'],
              ['Search', '/'],
              ['Analytics', 'A'],
              ['Command palette', `${MOD_LABEL} K`],
              ['Close sheet or dialog', 'Esc'],
            ].map(([label, key]) => (
              <div key={label} className="flex items-center justify-between gap-3">
                <dt className="text-muted">{label}</dt>
                <dd>
                  <kbd className="rounded border border-line bg-canvas px-1.5 py-0.5 text-[10px] text-faint">
                    {key}
                  </kbd>
                </dd>
              </div>
            ))}
          </dl>
        </section>

        <section className="rounded-control border border-line bg-canvas/40 px-3 py-2.5">
          <p className="text-[11px] leading-relaxed text-faint">
            tasklight stores everything locally with IndexedDB. Clearing site data
            removes tasks; export a backup first.
          </p>
        </section>
      </div>
    </dialog>
  )
}
