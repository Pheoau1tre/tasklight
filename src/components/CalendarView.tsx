import { useEffect, useMemo, useRef, useState } from 'react'
import { cx } from '../lib/cx'
import {
  WEEKDAYS,
  formatDue,
  formatFullDate,
  formatMonth,
  monthGrid,
  monthOf,
  shiftMonth,
} from '../lib/date'
import type { Task } from '../types'
import { Icon } from './Icon'

interface CalendarViewProps {
  tasks: Task[]
  today: string
  onEdit: (id: string) => void
  onCreate: (dateISO: string) => void
  onToggle: (id: string) => void
}

const DOT: Record<Task['priority'], string> = {
  low: 'bg-low',
  medium: 'bg-medium',
  high: 'bg-high',
}

const EDGE: Record<Task['priority'], string> = {
  low: 'border-l-low/70',
  medium: 'border-l-medium/70',
  high: 'border-l-high/70',
}

function DoneToggle({ task, onToggle }: { task: Task; onToggle: (id: string) => void }) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={task.completed}
      aria-label={
        task.completed ? `Mark "${task.title}" as not done` : `Mark "${task.title}" as done`
      }
      onClick={(event) => {
        event.stopPropagation()
        onToggle(task.id)
      }}
      className={cx(
        'grid size-6 shrink-0 place-items-center rounded-md border transition-all duration-150 active:scale-90',
        task.completed
          ? 'border-accent bg-accent text-accent-ink'
          : 'border-line-strong text-transparent hover:border-accent/70 hover:bg-accent/10',
      )}
    >
      <Icon
        name="check"
        strokeWidth={3}
        className={cx('size-3.5', task.completed ? 'opacity-100' : 'opacity-0')}
      />
    </button>
  )
}

interface DayPanelProps {
  date: string
  tasks: Task[]
  onClose: () => void
  onEdit: (id: string) => void
  onCreate: (dateISO: string) => void
  onToggle: (id: string) => void
}

function DayPanel({
  date,
  tasks,
  onClose,
  onEdit,
  onCreate,
  onToggle,
}: DayPanelProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const dialog = dialogRef.current
    if (dialog && !dialog.open) dialog.showModal()
  }, [])

  function close() {
    dialogRef.current?.close()
  }

  return (
    <dialog
      ref={dialogRef}
      onClose={onClose}
      onCancel={(event) => {
        event.preventDefault()
        close()
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) close()
      }}
      aria-labelledby="day-panel-title"
      className="m-auto max-h-[90dvh] w-[min(94vw,26rem)] overflow-y-auto rounded-2xl border border-line bg-surface p-0 text-ink shadow-pop backdrop:bg-[#040507]/75 backdrop:backdrop-blur-[3px] [animation:pop_180ms_ease-out]"
    >
      <div className="flex items-start justify-between gap-3 border-b border-line px-5 py-4">
        <div>
          <p className="text-[10px] font-medium uppercase tracking-wider text-faint">
            Selected day
          </p>
          <h2 id="day-panel-title" className="mt-0.5 text-base font-semibold tracking-tight">
            {formatFullDate(date)}
          </h2>
          <p className="mt-0.5 text-[11px] text-faint">
            {tasks.length} {tasks.length === 1 ? 'task' : 'tasks'}
          </p>
        </div>
        <button
          type="button"
          onClick={close}
          aria-label="Close day"
          className="grid size-8 place-items-center rounded-md text-faint transition-colors hover:bg-hover hover:text-ink"
        >
          <Icon name="x" className="size-4" />
        </button>
      </div>

      <div className="px-4 py-4">
        {tasks.length === 0 ? (
          <p className="py-3 text-center text-xs text-faint">Nothing scheduled.</p>
        ) : (
          <ul className="space-y-1">
            {tasks.map((task) => (
              <li
                key={task.id}
                className={cx(
                  'flex items-center gap-2 rounded-control border border-l-2 border-line bg-raised p-1.5',
                  EDGE[task.priority],
                  task.completed && 'opacity-60',
                )}
              >
                <DoneToggle task={task} onToggle={onToggle} />
                <button
                  type="button"
                  onClick={() => onEdit(task.id)}
                  className="flex min-w-0 flex-1 items-center gap-2 text-left"
                >
                  <span
                    className={cx(
                      'size-1.5 shrink-0 rounded-full',
                      DOT[task.priority],
                      task.completed && 'opacity-40',
                    )}
                    aria-hidden="true"
                  />
                  <span
                    className={cx(
                      'truncate text-[13px]',
                      task.completed ? 'text-faint line-through' : 'text-ink',
                    )}
                  >
                    {task.title}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}

        <button
          type="button"
          onClick={() => onCreate(date)}
          className="mt-3 flex h-9 w-full items-center justify-center gap-1.5 rounded-control bg-accent text-xs font-semibold text-accent-ink transition-colors hover:bg-accent-strong"
        >
          <Icon name="plus" className="size-3.5" strokeWidth={2.25} />
          Add task
        </button>
      </div>
    </dialog>
  )
}

export function CalendarView({
  tasks,
  today,
  onEdit,
  onCreate,
  onToggle,
}: CalendarViewProps) {
  const [month, setMonth] = useState(() => monthOf(today))
  const [selectedDate, setSelectedDate] = useState<string | null>(null)
  const days = useMemo(() => monthGrid(month), [month])
  const monthTasks = useMemo(
    () =>
      tasks
        .filter((task) => task.dueDate?.startsWith(month))
        .sort((a, b) => (a.dueDate ?? '').localeCompare(b.dueDate ?? '')),
    [tasks, month],
  )

  const byDate = useMemo(() => {
    const map = new Map<string, Task[]>()
    for (const task of tasks) {
      if (!task.dueDate) continue
      const group = map.get(task.dueDate)
      if (group) group.push(task)
      else map.set(task.dueDate, [task])
    }
    return map
  }, [tasks])

  return (
    <div className="[animation:rise_180ms_ease-out]">
      <section
        aria-label="Task calendar"
        className="overflow-hidden rounded-card border border-line bg-surface shadow-lift"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-3">
          <div className="flex items-center gap-1.5">
            <h2 className="mr-1 text-sm font-semibold tracking-tight text-ink">
              {formatMonth(month)}
            </h2>
            <button
              type="button"
              onClick={() => setMonth((current) => shiftMonth(current, -1))}
              aria-label="Previous month"
              className="grid size-7 place-items-center rounded-md text-faint transition-colors hover:bg-hover hover:text-ink"
            >
              <Icon name="chevron-left" className="size-4" />
            </button>
            <button
              type="button"
              onClick={() => setMonth((current) => shiftMonth(current, 1))}
              aria-label="Next month"
              className="grid size-7 place-items-center rounded-md text-faint transition-colors hover:bg-hover hover:text-ink"
            >
              <Icon name="chevron-right" className="size-4" />
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setMonth(monthOf(today))}
              className="h-8 rounded-control border border-line px-2.5 text-xs text-muted transition-colors hover:border-line-strong hover:text-ink"
            >
              Today
            </button>
            <button
              type="button"
              onClick={() => onCreate(today)}
              className="flex h-8 min-w-28 items-center justify-center gap-1.5 rounded-control bg-accent px-4 text-xs font-semibold text-accent-ink transition-colors hover:bg-accent-strong active:translate-y-px"
            >
              <Icon name="plus" className="size-3.5" strokeWidth={2.25} />
              Add task
            </button>
          </div>
        </div>

        <div>
          <div>
            <div className="grid grid-cols-7 border-b border-line bg-canvas/40">
              {WEEKDAYS.map((day) => (
                <div
                  key={day}
                  className="py-2 text-center text-[10px] font-medium uppercase tracking-wider text-faint"
                >
                  {day}
                </div>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-px bg-line">
              {days.map((date) => {
                const inMonth = date.startsWith(month)
                const isToday = date === today
                const dayTasks = byDate.get(date) ?? []
                const shown = dayTasks.slice(0, 2)
                const extra = dayTasks.length - shown.length

                return (
                  <div
                    key={date}
                    onClick={() => setSelectedDate(date)}
                    className={cx(
                      'group flex h-24 cursor-pointer select-none flex-col overflow-hidden p-1.5 transition-colors hover:bg-accent/[0.06] hover:ring-1 hover:ring-inset hover:ring-accent/40 sm:h-28',
                      inMonth ? 'bg-surface' : 'bg-canvas/60',
                      selectedDate === date && 'bg-accent/[0.06] ring-1 ring-inset ring-accent/40',
                    )}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <button
                        type="button"
                        onClick={(event) => {
                          event.stopPropagation()
                          setSelectedDate(date)
                        }}
                        aria-label={`Open ${formatFullDate(date)}`}
                        className={cx(
                          'tabular grid size-6 place-items-center rounded-full text-[11px] transition-colors hover:bg-hover',
                          isToday
                            ? 'bg-accent font-semibold text-accent-ink'
                            : inMonth
                              ? 'text-muted hover:text-ink'
                              : 'text-faint hover:text-muted',
                        )}
                      >
                        {Number(date.slice(8, 10))}
                      </button>
                      <div className="flex items-center gap-0.5">
                        {extra > 0 && (
                          <span className="tabular text-[10px] text-faint">+{extra}</span>
                        )}
                        <button
                          type="button"
                          onClick={(event) => {
                            event.stopPropagation()
                            onCreate(date)
                          }}
                          aria-label={`Add task on ${formatDue(date, today)}`}
                          className={cx(
                            'grid size-6 place-items-center rounded-md border border-accent/20 bg-accent/5 text-accent/70 shadow-sm transition-all hover:border-accent hover:bg-accent hover:text-accent-ink focus-visible:opacity-100 group-hover:opacity-100 max-sm:hidden',
                            selectedDate === date ? 'opacity-100' : 'opacity-0',
                          )}
                        >
                          <Icon name="plus" className="size-3.5" />
                        </button>
                      </div>
                    </div>

                    <span className="sr-only">
                      {dayTasks.length} {dayTasks.length === 1 ? 'task' : 'tasks'}
                    </span>

                    <div className="mt-1.5 flex flex-wrap items-center gap-1 sm:hidden" aria-hidden="true">
                      {dayTasks.slice(0, 7).map((task) => (
                        <span
                          key={task.id}
                          className={cx(
                            'size-1.5 rounded-full',
                            DOT[task.priority],
                            task.completed && 'opacity-40',
                          )}
                        />
                      ))}
                      {dayTasks.length > 7 && (
                        <span className="text-[9px] leading-none text-faint">
                          +{dayTasks.length - 7}
                        </span>
                      )}
                    </div>

                    <div className="mt-1 hidden space-y-1 sm:block">
                      {shown.map((task) => (
                        <div
                          key={task.id}
                          onClick={(event) => {
                            event.stopPropagation()
                            onEdit(task.id)
                          }}
                          className={cx(
                            'flex cursor-pointer items-start gap-1 rounded-md border border-l-2 border-line bg-raised p-1 shadow-sm transition-shadow hover:ring-1 hover:ring-accent/60',
                            EDGE[task.priority],
                            task.completed && 'opacity-60',
                          )}
                        >
                          <DoneToggle task={task} onToggle={onToggle} />
                          <button
                            type="button"
                            onClick={(event) => {
                              event.stopPropagation()
                              onEdit(task.id)
                            }}
                            title={task.title}
                            className="flex min-w-0 flex-1 items-start gap-1 py-0.5 text-left transition-colors hover:text-accent-strong"
                          >
                            <span
                              className={cx(
                                'line-clamp-2 text-[11px] font-medium leading-tight',
                                task.completed
                                  ? 'text-faint line-through'
                                  : 'text-ink/90',
                              )}
                            >
                              {task.title}
                            </span>
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        </div>

        <div className="border-t border-line px-2 py-2 sm:hidden">
          <p className="px-1 pb-1 text-[10px] font-medium uppercase tracking-wider text-faint">
            Scheduled this month
          </p>
          {monthTasks.length === 0 ? (
            <p className="px-1 py-2 text-xs text-faint">Nothing scheduled.</p>
          ) : (
            <ul className="space-y-1">
              {monthTasks.map((task) => (
                <li
                  key={task.id}
                  onClick={() => onEdit(task.id)}
                  className={cx(
                    'flex cursor-pointer items-center gap-1 rounded-md border border-l-2 border-line bg-raised p-1 shadow-sm transition-shadow hover:ring-1 hover:ring-accent/60',
                    EDGE[task.priority],
                    task.completed && 'opacity-60',
                  )}
                >
                  <DoneToggle task={task} onToggle={onToggle} />
                  <button
                    type="button"
                    onClick={(event) => {
                      event.stopPropagation()
                      onEdit(task.id)
                    }}
                    className="flex min-w-0 flex-1 items-center gap-2 rounded px-1 py-1 text-left text-xs transition-colors hover:bg-hover"
                  >
                    <span className="tabular w-16 shrink-0 text-[10.5px] text-faint">
                      {task.dueDate ? formatDue(task.dueDate, today) : ''}
                    </span>
                    <span
                      className={cx(
                        'size-1.5 shrink-0 rounded-full',
                        DOT[task.priority],
                        task.completed && 'opacity-40',
                      )}
                      aria-hidden="true"
                    />
                    <span
                      className={cx(
                        'truncate',
                        task.completed ? 'text-faint line-through' : 'text-ink/90',
                      )}
                    >
                      {task.title}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      <p className="mt-2 px-1 text-[11px] text-faint">
        Tasks without a due date appear in list view only.
      </p>

      {selectedDate && (
        <DayPanel
          date={selectedDate}
          tasks={byDate.get(selectedDate) ?? []}
          onClose={() => setSelectedDate(null)}
          onEdit={(id) => {
            setSelectedDate(null)
            onEdit(id)
          }}
          onCreate={(dateISO) => {
            setSelectedDate(null)
            onCreate(dateISO)
          }}
          onToggle={onToggle}
        />
      )}
    </div>
  )
}
