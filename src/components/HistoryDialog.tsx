import { useEffect, useRef, useState, type MouseEvent } from 'react'
import { cx } from '../lib/cx'
import { formatFullDate } from '../lib/date'
import { Icon } from './Icon'

interface HistoryDialogProps {
  startDate: string | null
  restDays: string[]
  today: string
  onStartFresh: () => void
  onRestore: () => void
  onRebuild: () => void
  onToggleRestDay: () => void
  onClearRestDays: () => void
  onClose: () => void
}

export function HistoryDialog({
  startDate,
  restDays,
  today,
  onStartFresh,
  onRestore,
  onRebuild,
  onToggleRestDay,
  onClearRestDays,
  onClose,
}: HistoryDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const [confirmRebuild, setConfirmRebuild] = useState(false)
  const restToday = restDays.includes(today)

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

  const actions = [
    {
      id: 'fresh',
      title: 'Start fresh today',
      description:
        'Hide everything before today from the dashboard. Your tasks and raw history stay untouched, and you can show it again anytime.',
      label: startDate === today ? 'Already started today' : 'Start fresh',
      run: onStartFresh,
      disabled: startDate === today,
    },
    {
      id: 'rebuild',
      title: 'Rebuild from tasks',
      description:
        'Recompute history from the tasks you still have. Useful if the numbers look wrong. History for deleted tasks and repeated completions is dropped.',
      label: 'Rebuild',
      run: onRebuild,
      disabled: false,
    },
    ...(startDate !== null
      ? [
          {
            id: 'restore',
            title: 'Show full history',
            description:
              'Bring back every stored event and count the whole timeline again.',
            label: 'Show all',
            run: onRestore,
            disabled: false,
          },
        ]
      : []),
  ]

  return (
    <dialog
      ref={dialogRef}
      onClose={onClose}
      onCancel={(event) => {
        event.preventDefault()
        close()
      }}
      onClick={handleBackdropClick}
      aria-labelledby="history-title"
      aria-describedby="history-intro"
      className="m-auto max-h-[90dvh] w-[min(94vw,34rem)] overflow-y-auto rounded-2xl border border-line bg-surface p-0 text-ink shadow-pop backdrop:bg-[#040507]/75 backdrop:backdrop-blur-[3px] [animation:pop_180ms_ease-out]"
    >
      <div className="flex items-start justify-between gap-3 border-b border-line px-5 py-4">
        <div>
          <h2 id="history-title" className="text-base font-semibold tracking-tight">
            Analytics history
          </h2>
          <p className="mt-0.5 text-[11px] text-faint">
            {startDate
              ? `Counting since ${formatFullDate(startDate)}`
              : 'Counting every stored event'}
          </p>
        </div>
        <button
          type="button"
          onClick={close}
          aria-label="Close analytics history"
          className="grid size-8 place-items-center rounded-md text-faint transition-colors hover:bg-hover hover:text-ink"
        >
          <Icon name="x" className="size-4" />
        </button>
      </div>

      <div className="space-y-4 px-5 py-5">
        <p id="history-intro" className="text-xs leading-relaxed text-muted">
          Numbers are a snapshot, not a verdict. Late work still counts. Change the
          window whenever it stops helping; none of these actions touch your tasks.
        </p>

        <ul className="space-y-2">
          {actions.map((action) => (
            <li
              key={action.id}
              className="rounded-control border border-line bg-canvas/40 p-3"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-medium text-ink">{action.title}</p>
                  <p className="mt-0.5 text-[11px] leading-relaxed text-faint">
                    {action.description}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={action.disabled}
                  aria-label={action.title}
                  onClick={() => {
                    if (action.id === 'rebuild') {
                      setConfirmRebuild(true)
                      return
                    }
                    action.run()
                    close()
                  }}
                  className="h-8 shrink-0 rounded-control border border-line-strong px-3 text-xs text-ink transition-colors hover:bg-hover disabled:cursor-not-allowed disabled:opacity-40"
                >
                  {action.id === 'rebuild' && confirmRebuild
                    ? 'Confirm below'
                    : action.label}
                </button>
              </div>
            </li>
          ))}
        </ul>

        {confirmRebuild && (
          <div
            role="alert"
            className="rounded-control border border-danger/30 bg-danger/5 p-3"
          >
            <p className="text-xs font-medium text-ink">Rebuild analytics now?</p>
            <p className="mt-0.5 text-[11px] leading-relaxed text-muted">
              This drops history for deleted tasks and repeated completions. Tasks
              stay. An undo toast follows, but it disappears after a few seconds.
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  onRebuild()
                  close()
                }}
                className="h-8 rounded-control bg-danger px-3 text-xs font-semibold text-canvas transition-opacity hover:opacity-90"
              >
                Yes, rebuild
              </button>
              <button
                type="button"
                onClick={() => setConfirmRebuild(false)}
                className="h-8 rounded-control px-2 text-xs text-muted transition-colors hover:bg-hover hover:text-ink"
              >
                Cancel
              </button>
            </div>
          </div>
        )}

        <section className="rounded-control border border-line bg-canvas/40 p-3">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="min-w-0 flex-1">
              <p className="text-xs font-medium text-ink">Rest day</p>
              <p className="mt-0.5 text-[11px] leading-relaxed text-faint">
                A rest day keeps your streak alive without counting a completion.
                Use it when life happens. It does not hide anything else.
              </p>
            </div>
            <button
              type="button"
              aria-pressed={restToday}
              onClick={onToggleRestDay}
              className={cx(
                'h-8 shrink-0 rounded-control border px-3 text-xs transition-colors',
                restToday
                  ? 'border-accent/40 bg-accent/10 text-accent'
                  : 'border-line-strong text-ink hover:bg-hover',
              )}
            >
              Rest day
            </button>
          </div>

          {restDays.length > 0 && (
            <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-2">
              <p className="text-[10px] text-faint">
                {restDays.length} saved {restDays.length === 1 ? 'day' : 'days'}
              </p>
              <button
                type="button"
                onClick={onClearRestDays}
                className="h-7 rounded-control px-2 text-[10px] text-muted transition-colors hover:bg-hover hover:text-ink"
              >
                Clear rest days
              </button>
            </div>
          )}
        </section>

        <p className="text-[10.5px] leading-relaxed text-faint">
          History lives only in this browser. Export a backup from Settings to keep
          it safe.
        </p>
      </div>
    </dialog>
  )
}
