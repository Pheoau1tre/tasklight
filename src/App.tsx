import { useEffect, useMemo, useRef, useState } from 'react'
import { CommandPalette, type PaletteCommand } from './components/CommandPalette'
import { Composer } from './components/Composer'
import { EditTaskDialog } from './components/EditTaskDialog'
import { Icon } from './components/Icon'
import { TaskItem } from './components/TaskItem'
import { Toaster } from './components/Toaster'
import { useTasks } from './hooks/useTasks'
import { cx } from './lib/cx'
import { formatToday, todayISO } from './lib/date'
import { collectTags, countCompleted, filterTasks } from './lib/tasks'
import type { StatusFilter } from './types'

const FILTERS: Array<{ value: StatusFilter; label: string }> = [
  { value: 'all', label: 'All' },
  { value: 'active', label: 'Active' },
  { value: 'done', label: 'Done' },
]

const IS_MAC =
  typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.userAgent)
const MOD_LABEL = IS_MAC ? '⌘' : 'Ctrl'

export default function App() {
  const {
    tasks,
    phase,
    notice,
    dismissNotice,
    retry,
    addTask,
    editTask,
    toggle,
    removeTask,
    clearCompleted,
  } = useTasks()

  const [status, setStatus] = useState<StatusFilter>('all')
  const [query, setQuery] = useState('')
  const [tag, setTag] = useState<string | null>(null)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [paletteOpen, setPaletteOpen] = useState(false)
  const [today] = useState(todayISO)
  const composerRef = useRef<HTMLInputElement>(null)
  const searchRef = useRef<HTMLInputElement>(null)

  const tags = useMemo(() => collectTags(tasks), [tasks])
  const activeTag =
    tag && tags.some((item) => item.toLowerCase() === tag.toLowerCase()) ? tag : null
  const doneCount = countCompleted(tasks)
  const openCount = tasks.length - doneCount
  const visible = useMemo(
    () => filterTasks(tasks, { status, query, tag: activeTag }),
    [tasks, status, query, activeTag],
  )
  const editing = editingId ? (tasks.find((task) => task.id === editingId) ?? null) : null
  const filtersActive = status !== 'all' || query.trim() !== '' || activeTag !== null

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      const mod = event.metaKey || event.ctrlKey
      if (mod && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        setPaletteOpen((open) => !open)
        return
      }
      if (mod || event.altKey || paletteOpen || editingId) return
      const target = event.target
      if (
        target instanceof HTMLElement &&
        target.closest('input, textarea, select, [contenteditable="true"]')
      ) {
        return
      }
      if (event.key === 'n' || event.key === 'N') {
        event.preventDefault()
        composerRef.current?.focus()
      } else if (event.key === '/') {
        event.preventDefault()
        searchRef.current?.focus()
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [paletteOpen, editingId])

  function resetFilters() {
    setQuery('')
    setTag(null)
    setStatus('all')
  }

  const commands: PaletteCommand[] = [
    {
      id: 'new',
      label: 'New task',
      hint: 'N',
      keywords: 'add create',
      run: () => document.getElementById('new-task')?.focus(),
    },
    {
      id: 'search',
      label: 'Search tasks',
      hint: '/',
      keywords: 'find filter',
      run: () => document.getElementById('task-search')?.focus(),
    },
    { id: 'all', label: 'Show all tasks', run: () => setStatus('all') },
    {
      id: 'active',
      label: 'Show active tasks',
      keywords: 'open todo',
      run: () => setStatus('active'),
    },
    { id: 'done', label: 'Show completed tasks', run: () => setStatus('done') },
  ]

  if (doneCount > 0) {
    commands.push({
      id: 'clear',
      label: `Clear ${doneCount} completed ${doneCount === 1 ? 'task' : 'tasks'}`,
      keywords: 'delete remove done',
      run: clearCompleted,
    })
  }

  if (filtersActive) {
    commands.push({
      id: 'reset',
      label: 'Clear filters',
      keywords: 'reset show everything',
      run: resetFilters,
    })
  }

  return (
    <div className="mx-auto min-h-svh w-full max-w-2xl px-4 pb-20 pt-10 sm:px-6 sm:pt-14">
      <header className="mb-7 flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <span className="grid size-8 place-items-center rounded-[10px] border border-line bg-surface shadow-lift">
              <Icon name="check" className="size-4 text-accent" strokeWidth={2.5} />
            </span>
            <h1 className="text-[22px] font-semibold tracking-tight text-ink">tasklight</h1>
          </div>
          <p className="mt-1.5 text-[13px] text-muted">{formatToday()}</p>
        </div>

        <div className="flex flex-col items-end gap-2">
          <p className="text-[13px] text-muted">
            <span className="tabular font-medium text-ink">{openCount}</span> open
            <span className="px-1.5 text-line-strong">·</span>
            <span className="tabular">{doneCount}</span> done
          </p>
          <button
            type="button"
            onClick={() => setPaletteOpen(true)}
            className="flex h-7 items-center gap-1.5 rounded-control border border-line bg-surface px-2 text-[11px] text-faint transition-colors hover:border-line-strong hover:text-muted"
          >
            <Icon name="command" className="size-3" />
            Commands
            <kbd className="rounded border border-line bg-raised px-1 py-px text-[10px]">
              {MOD_LABEL} K
            </kbd>
          </button>
        </div>
      </header>

      <main id="main">
        <Composer onAdd={addTask} titleRef={composerRef} />

        <div className="mt-6 flex flex-col gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex h-9 min-w-44 flex-1 items-center gap-2 rounded-control border border-line bg-surface px-2.5 transition-colors focus-within:border-accent/50 focus-within:ring-2 focus-within:ring-accent/15">
              <Icon name="search" className="size-3.5 shrink-0 text-faint" />
              <input
                ref={searchRef}
                id="task-search"
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search tasks"
                aria-label="Search tasks"
                className="h-full w-full min-w-0 bg-transparent text-[13px] text-ink outline-none placeholder:text-faint [&::-webkit-search-cancel-button]:appearance-none"
              />
              {query ? (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  aria-label="Clear search"
                  className="grid size-6 shrink-0 place-items-center rounded-md text-faint transition-colors hover:bg-hover hover:text-ink"
                >
                  <Icon name="x" className="size-3" />
                </button>
              ) : (
                <kbd className="shrink-0 rounded border border-line bg-canvas px-1.5 py-0.5 text-[10px] text-faint">
                  /
                </kbd>
              )}
            </div>

            <div
              role="group"
              aria-label="Filter by status"
              className="flex items-center gap-0.5 rounded-control border border-line bg-surface p-0.5"
            >
              {FILTERS.map((filter) => {
                const count =
                  filter.value === 'all'
                    ? tasks.length
                    : filter.value === 'active'
                      ? openCount
                      : doneCount
                const active = status === filter.value
                return (
                  <button
                    key={filter.value}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setStatus(filter.value)}
                    className={cx(
                      'flex h-8 items-center gap-1.5 rounded-[7px] px-2.5 text-xs transition-colors',
                      active ? 'bg-raised text-ink' : 'text-faint hover:text-muted',
                    )}
                  >
                    {filter.label}
                    <span
                      className={cx(
                        'tabular rounded px-1 text-[10px]',
                        active ? 'bg-accent/15 text-accent' : 'text-faint',
                      )}
                    >
                      {count}
                    </span>
                  </button>
                )
              })}
            </div>
          </div>

          {tags.length > 0 && (
            <div
              role="group"
              aria-label="Filter by tag"
              className="flex flex-wrap items-center gap-1.5"
            >
              <span className="pr-0.5 text-[10px] font-medium uppercase tracking-wider text-faint">
                Tags
              </span>
              {tags.map((item) => {
                const active = activeTag?.toLowerCase() === item.toLowerCase()
                return (
                  <button
                    key={item}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setTag(active ? null : item)}
                    className={cx(
                      'inline-flex h-6 items-center rounded-full border px-2.5 text-[11px] transition-colors',
                      active
                        ? 'border-accent/40 bg-accent/10 text-accent'
                        : 'border-line text-muted hover:border-line-strong hover:text-ink',
                    )}
                  >
                    #{item}
                  </button>
                )
              })}
            </div>
          )}
        </div>

        <section
          aria-label="Tasks"
          className="mt-4 overflow-hidden rounded-card border border-line bg-surface shadow-lift"
        >
          {phase === 'loading' && (
            <div>
              <span role="status" className="sr-only">
                Loading tasks
              </span>
              <div aria-hidden="true" className="divide-y divide-line/70">
                {[0, 1, 2].map((row) => (
                  <div key={row} className="flex gap-3 px-4 py-4">
                    <div className="size-5 shrink-0 rounded-md bg-hover" />
                    <div className="flex-1 space-y-2">
                      <div className="h-3.5 w-2/5 rounded bg-hover" />
                      <div className="h-2.5 w-1/4 rounded bg-hover" />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {phase === 'error' && (
            <div className="px-6 py-14 text-center">
              <Icon name="alert" className="mx-auto size-6 text-danger" />
              <h2 className="mt-3 text-sm font-medium text-ink">Your tasks didn’t load</h2>
              <p className="mx-auto mt-1 max-w-xs text-xs leading-relaxed text-muted">
                This browser blocked local storage. Allow site data, then retry.
              </p>
              <button
                type="button"
                onClick={() => void retry()}
                className="mt-4 h-8 rounded-control border border-line-strong px-3 text-xs text-ink transition-colors hover:bg-hover"
              >
                Retry
              </button>
            </div>
          )}

          {phase === 'ready' && visible.length === 0 && (
            <div className="px-6 py-14 text-center">
              <Icon
                name={filtersActive ? 'search' : 'spark'}
                className="mx-auto size-6 text-accent"
              />
              <h2 className="mt-3 text-balance text-sm font-medium text-ink">
                {filtersActive ? 'Nothing matches.' : 'A clear slate.'}
              </h2>
              <p className="mx-auto mt-1 max-w-xs text-xs leading-relaxed text-muted">
                {filtersActive
                  ? 'Try a different search, status, or tag.'
                  : 'Add your first task above. Everything stays in this browser.'}
              </p>
              <button
                type="button"
                onClick={() => {
                  if (filtersActive) {
                    resetFilters()
                  } else {
                    composerRef.current?.focus()
                  }
                }}
                className="mt-4 h-8 rounded-control border border-line-strong px-3 text-xs text-ink transition-colors hover:bg-hover"
              >
                {filtersActive ? 'Clear filters' : 'Write the first task'}
              </button>
            </div>
          )}

          {phase === 'ready' && visible.length > 0 && (
            <ul className="divide-y divide-line/70">
              {visible.map((task) => (
                <TaskItem
                  key={task.id}
                  task={task}
                  today={today}
                  onToggle={toggle}
                  onEdit={setEditingId}
                  onDelete={removeTask}
                  onTagClick={setTag}
                />
              ))}
            </ul>
          )}
        </section>

        <footer className="mt-4 flex flex-wrap items-center justify-between gap-3 px-1 text-[11px] text-faint">
          <p>
            Saved in this browser only.
            <span className="hidden sm:inline"> Press N for a new task, / to search.</span>
          </p>
          {doneCount > 0 && (
            <button
              type="button"
              onClick={clearCompleted}
              className="rounded-md px-1.5 py-0.5 transition-colors hover:bg-hover hover:text-muted"
            >
              Clear completed
            </button>
          )}
        </footer>
      </main>

      {editing && (
        <EditTaskDialog
          key={editing.id}
          task={editing}
          onClose={() => setEditingId(null)}
          onSave={editTask}
        />
      )}

      <CommandPalette
        open={paletteOpen}
        commands={commands}
        onClose={() => setPaletteOpen(false)}
      />

      <Toaster notice={notice} onDismiss={dismissNotice} />
    </div>
  )
}
