import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { AnalyticsView } from './components/AnalyticsView'
import { BrandMark } from './components/BrandMark'
import { CalendarView } from './components/CalendarView'
import { CommandPalette, type PaletteCommand } from './components/CommandPalette'
import { Composer } from './components/Composer'
import { Icon } from './components/Icon'
import { SettingsDialog } from './components/SettingsDialog'
import { Sidebar } from './components/Sidebar'
import { TaskItem } from './components/TaskItem'
import { TaskSheet } from './components/TaskSheet'
import { Toaster } from './components/Toaster'
import { useAnalyticsPrefs } from './hooks/useAnalyticsPrefs'
import { useTasks } from './hooks/useTasks'
import { useWeeklyGoal } from './hooks/useWeeklyGoal'
import { cx } from './lib/cx'
import { formatToday, todayISO } from './lib/date'
import {
  collectTagCounts,
  countCompleted,
  filterTasks,
  groupTasks,
  type TagCount,
} from './lib/tasks'
import type { StatusFilter, TaskFields, ViewMode } from './types'

const FILTERS: Array<{ value: StatusFilter; label: string }> = [
  { value: 'all', label: 'All' },
  { value: 'active', label: 'Active' },
  { value: 'done', label: 'Done' },
]

const VIEW_OPTIONS: Array<{
  value: ViewMode
  label: string
  icon: 'list' | 'calendar' | 'chart'
}> = [
  { value: 'list', label: 'List', icon: 'list' },
  { value: 'calendar', label: 'Calendar', icon: 'calendar' },
  { value: 'analytics', label: 'Analytics', icon: 'chart' },
]

const MOBILE_TAG_LIMIT = 6

type DialogState =
  | { mode: 'create'; dueDate: string | null }
  | { mode: 'edit'; id: string }

const IS_MAC =
  typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.userAgent)
const MOD_LABEL = IS_MAC ? '⌘' : 'Ctrl'

export default function App() {
  const {
    tasks,
    events,
    phase,
    notice,
    saving,
    lastSavedAt,
    dismissNotice,
    retry,
    replaceAll,
    addTask,
    editTask,
    comment,
    toggle,
    removeTask,
    clearCompleted,
    rebuildHistory,
  } = useTasks()

  const [view, setView] = useState<ViewMode>('list')
  const [status, setStatus] = useState<StatusFilter>('all')
  const [query, setQuery] = useState('')
  const [selectedTags, setSelectedTags] = useState<string[]>([])
  const [dialog, setDialog] = useState<DialogState | null>(null)
  const [paletteOpen, setPaletteOpen] = useState(false)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [tagsExpanded, setTagsExpanded] = useState(false)
  const [today, setToday] = useState(todayISO)
  const [weeklyGoal, setWeeklyGoal] = useWeeklyGoal()
  const { startDate, restDays, setStartDate, toggleRestDay, clearRestDays } =
    useAnalyticsPrefs()
  const composerRef = useRef<HTMLInputElement>(null)
  const searchRef = useRef<HTMLInputElement>(null)

  const tagCounts = useMemo(() => collectTagCounts(tasks), [tasks])
  const activeTags = useMemo(
    () =>
      selectedTags.filter((selected) =>
        tagCounts.some((item) => item.tag.toLowerCase() === selected.toLowerCase()),
      ),
    [selectedTags, tagCounts],
  )
  const activeMobileEntries = activeTags
    .map((selected) =>
      tagCounts.find((item) => item.tag.toLowerCase() === selected.toLowerCase()),
    )
    .filter((item): item is TagCount => Boolean(item))
  const cappedMobileTags = tagCounts.slice(0, MOBILE_TAG_LIMIT)
  const visibleMobileTags = tagsExpanded
    ? tagCounts
    : [
        ...new Map(
          [...cappedMobileTags, ...activeMobileEntries].map((item) => [
            item.tag.toLowerCase(),
            item,
          ]),
        ).values(),
      ]
  const doneCount = countCompleted(tasks)
  const openCount = tasks.length - doneCount
  const visible = useMemo(
    () => filterTasks(tasks, { status, query, tags: activeTags }),
    [tasks, status, query, activeTags],
  )
  const calendarTasks = useMemo(
    () => filterTasks(tasks, { status: 'all', query: '', tags: activeTags }),
    [tasks, activeTags],
  )
  const analyticsEvents = useMemo(() => {
    if (activeTags.length === 0) return events
    const wanted = activeTags.map((tag) => tag.toLowerCase())
    return events.filter((event) =>
      wanted.every((tag) =>
        event.tags.some((eventTag) => eventTag.toLowerCase() === tag),
      ),
    )
  }, [events, activeTags])
  const groups = useMemo(() => groupTasks(visible, today), [visible, today])
  const editingTask =
    dialog?.mode === 'edit' ? (tasks.find((task) => task.id === dialog.id) ?? null) : null
  const filtersActive = status !== 'all' || query.trim() !== '' || activeTags.length > 0

  const startNewTask = useCallback(() => {
    if (view === 'calendar') {
      setDialog({ mode: 'create', dueDate: today })
      return
    }
    setView('list')
    window.setTimeout(() => composerRef.current?.focus(), 0)
  }, [view, today])

  const focusSearch = useCallback(() => {
    setView('list')
    window.setTimeout(() => searchRef.current?.focus(), 0)
  }, [])

  useEffect(() => {
    function syncDay() {
      setToday((current) => {
        const next = todayISO()
        return next === current ? current : next
      })
    }
    const interval = window.setInterval(syncDay, 60_000)
    document.addEventListener('visibilitychange', syncDay)
    window.addEventListener('focus', syncDay)
    return () => {
      window.clearInterval(interval)
      document.removeEventListener('visibilitychange', syncDay)
      window.removeEventListener('focus', syncDay)
    }
  }, [])

  function showStatus(next: StatusFilter) {
    setStatus(next)
    setView('list')
  }

  function toggleTag(next: string) {
    setSelectedTags((current) =>
      current.some((tag) => tag.toLowerCase() === next.toLowerCase())
        ? current.filter((tag) => tag.toLowerCase() !== next.toLowerCase())
        : [...current, next],
    )
  }

  function resetFilters() {
    setQuery('')
    setSelectedTags([])
    setStatus('all')
  }

  function handleCreate(fields: TaskFields) {
    addTask(fields)
  }

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      const mod = event.metaKey || event.ctrlKey
      if (mod && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        setPaletteOpen((open) => !open)
        return
      }
      if (mod || event.altKey || paletteOpen || dialog || settingsOpen) return
      const target = event.target
      if (
        target instanceof HTMLElement &&
        target.closest('input, textarea, select, [contenteditable="true"]')
      ) {
        return
      }
      if (event.key === 'n' || event.key === 'N') {
        event.preventDefault()
        startNewTask()
      } else if (event.key === '/') {
        event.preventDefault()
        focusSearch()
      } else if (event.key === 'a' || event.key === 'A') {
        event.preventDefault()
        setView('analytics')
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [paletteOpen, dialog, settingsOpen, startNewTask, focusSearch])

  const commands: PaletteCommand[] = [
    {
      id: 'new',
      label: 'New task',
      hint: 'N',
      keywords: 'add create',
      run: startNewTask,
    },
    {
      id: 'search',
      label: 'Search tasks',
      hint: '/',
      keywords: 'find filter',
      run: focusSearch,
    },
    {
      id: 'list-view',
      label: 'Open list view',
      keywords: 'tasks home',
      run: () => setView('list'),
    },
    {
      id: 'calendar-view',
      label: 'Open calendar view',
      keywords: 'month schedule',
      run: () => setView('calendar'),
    },
    {
      id: 'analytics-view',
      label: 'Open analytics',
      hint: 'A',
      keywords: 'insights stats streak momentum achievements',
      run: () => setView('analytics'),
    },
    {
      id: 'rest-day',
      label: restDays.includes(today) ? 'Remove today’s rest day' : 'Take a rest day',
      keywords: 'streak grace pause forgive',
      run: () => toggleRestDay(today),
    },
    {
      id: 'settings',
      label: 'Open settings',
      keywords: 'backup export import shortcuts',
      run: () => setSettingsOpen(true),
    },
    { id: 'all', label: 'Show all tasks', run: () => showStatus('all') },
    {
      id: 'active',
      label: 'Show active tasks',
      keywords: 'open todo',
      run: () => showStatus('active'),
    },
    {
      id: 'done',
      label: 'Show completed tasks',
      run: () => showStatus('done'),
    },
    ...(doneCount > 0
      ? [
          {
            id: 'clear',
            label: `Clear ${doneCount} completed ${doneCount === 1 ? 'task' : 'tasks'}`,
            keywords: 'delete remove done',
            run: clearCompleted,
          },
        ]
      : []),
    ...(filtersActive
      ? [
          {
            id: 'reset',
            label: 'Clear filters',
            keywords: 'reset show everything',
            run: resetFilters,
          },
        ]
      : []),
  ]

  return (
    <div className="mx-auto min-h-svh w-full max-w-6xl px-4 pb-20 pt-8 sm:px-6 sm:pt-10">
      <div className="flex items-start gap-8">
        <Sidebar
          view={view}
          onViewChange={setView}
          tagCounts={tagCounts}
          activeTags={activeTags}
          onTagToggle={toggleTag}
          onClearTags={() => setSelectedTags([])}
          openCount={openCount}
          doneCount={doneCount}
          saving={saving}
          lastSavedAt={lastSavedAt}
          onOpenSettings={() => setSettingsOpen(true)}
        />

        <main id="main" className="min-w-0 flex-1">
          <header className="mb-6 flex flex-wrap items-start justify-between gap-4">
            <div className="flex items-start gap-3">
              <BrandMark className="size-10 shrink-0 shadow-lift" />
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-[24px] font-extrabold leading-none tracking-[-0.02em] text-ink">
                    tasklight
                  </h1>
                  <span className="rounded-full border border-accent/25 bg-accent/10 px-2 py-0.5 text-[9px] font-semibold uppercase tracking-[0.12em] text-accent">
                    Local-first
                  </span>
                </div>
                <p className="mt-1.5 text-[12px] text-muted">
                  <span className="text-faint">{formatToday()}</span>
                  <span className="px-1.5 text-line-strong">·</span>
                  Plan calmly. Nothing leaves this browser.
                </p>
              </div>
            </div>

            <div className="flex w-full flex-wrap items-center justify-between gap-3 md:w-auto md:justify-end">
              <p className="text-[13px] text-muted lg:hidden">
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

          <div
            role="group"
            aria-label="View"
            className="mb-4 flex items-center gap-0.5 rounded-control border border-line bg-surface p-0.5 lg:hidden"
          >
            {VIEW_OPTIONS.map((option) => {
              const active = view === option.value
              return (
                <button
                  key={option.value}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setView(option.value)}
                  className={cx(
                    'flex h-8 flex-1 items-center justify-center gap-1.5 rounded-[7px] text-xs transition-colors',
                    active ? 'bg-raised text-ink' : 'text-faint hover:text-muted',
                  )}
                >
                  <Icon
                    name={option.icon}
                    className={cx('size-3.5', active ? 'text-accent' : 'text-faint')}
                  />
                  {option.label}
                </button>
              )
            })}
          </div>

          {tagCounts.length > 0 && (
            <div
              role="group"
              aria-label="Filter by tag"
              className="mb-4 flex flex-wrap items-center gap-1.5 lg:hidden"
            >
              {visibleMobileTags.map(({ tag: item, count }) => {
                const active = activeTags.some(
                  (selected) => selected.toLowerCase() === item.toLowerCase(),
                )
                return (
                  <button
                    key={item}
                    type="button"
                    aria-pressed={active}
                    onClick={() => toggleTag(item)}
                    className={cx(
                      'inline-flex h-6 items-center gap-1 rounded-full border px-2.5 text-[11px] transition-colors',
                      active
                        ? 'border-accent/40 bg-accent/10 text-accent'
                        : 'border-line text-muted hover:border-line-strong hover:text-ink',
                    )}
                  >
                    #{item}
                    <span className="tabular text-[10px] text-faint">{count}</span>
                  </button>
                )
              })}
              {tagCounts.length > MOBILE_TAG_LIMIT && (
                <button
                  type="button"
                  aria-expanded={tagsExpanded}
                  onClick={() => setTagsExpanded((open) => !open)}
                  className="inline-flex h-6 items-center rounded-full border border-line px-2.5 text-[11px] text-faint transition-colors hover:border-line-strong hover:text-ink"
                >
                  {tagsExpanded ? 'Less' : `+${tagCounts.length - MOBILE_TAG_LIMIT} more`}
                </button>
              )}
              {activeTags.length > 0 && (
                <button
                  type="button"
                  onClick={() => setSelectedTags([])}
                  className="inline-flex h-6 items-center rounded-full px-2 text-[11px] text-faint transition-colors hover:bg-hover hover:text-ink"
                >
                  Clear tags
                </button>
              )}
            </div>
          )}

          {view === 'list' && (
            <>
              <Composer onAdd={addTask} titleRef={composerRef} />

              <div className="mt-6 flex flex-wrap items-center gap-2">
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
            </>
          )}

          {phase !== 'ready' ? (
            <section
              aria-label="Tasks"
              className="mt-4 overflow-hidden rounded-card border border-line bg-surface shadow-lift"
            >
              {phase === 'loading' ? (
                <div>
                  <span role="status" className="sr-only">
                    Loading tasks
                  </span>
                  <div aria-hidden="true" className="divide-y divide-line/70">
                    {[0, 1, 2].map((row) => (
                      <div key={row} className="flex gap-3 px-4 py-4">
                        <div className="size-6 shrink-0 rounded-md bg-hover" />
                        <div className="flex-1 space-y-2">
                          <div className="h-3.5 w-2/5 rounded bg-hover" />
                          <div className="h-2.5 w-1/4 rounded bg-hover" />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="px-6 py-14 text-center">
                  <Icon name="alert" className="mx-auto size-6 text-danger" />
                  <h2 className="mt-3 text-sm font-medium text-ink">
                    Your tasks didn’t load
                  </h2>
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
            </section>
          ) : view === 'list' ? (
            <section
              aria-label="Tasks"
              className="mt-4 overflow-hidden rounded-card border border-line bg-surface shadow-lift [animation:rise_180ms_ease-out]"
            >
              {visible.length === 0 ? (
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
                      ? activeTags.length > 1
                        ? 'No tasks match all selected tags.'
                        : 'Try a different search, status, or tag.'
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
              ) : (
                <div className="divide-y divide-line/70">
                  {groups.map((group) => (
                    <div key={group.id}>
                      <div
                        className={cx(
                          'flex items-center gap-2 px-4 py-2',
                          group.id === 'overdue' ? 'bg-high/[0.05]' : 'bg-canvas/30',
                        )}
                      >
                        <h2
                          className={cx(
                            'text-[10px] font-semibold uppercase tracking-[0.14em]',
                            group.id === 'overdue' ? 'text-danger' : 'text-faint',
                          )}
                        >
                          {group.label}
                        </h2>
                        <span className="tabular text-[10px] text-faint">
                          {group.tasks.length}
                        </span>
                      </div>
                      <ul className="divide-y divide-line/60">
                        {group.tasks.map((task) => (
                          <TaskItem
                            key={task.id}
                            task={task}
                            today={today}
                            onToggle={toggle}
                            onEdit={(id) => setDialog({ mode: 'edit', id })}
                            onDelete={removeTask}
                            onTagClick={toggleTag}
                          />
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              )}
            </section>
          ) : view === 'calendar' ? (
            <CalendarView
              tasks={calendarTasks}
              today={today}
              onEdit={(id) => setDialog({ mode: 'edit', id })}
              onCreate={(dateISO) => setDialog({ mode: 'create', dueDate: dateISO })}
              onToggle={toggle}
            />
          ) : (
            <AnalyticsView
              tasks={calendarTasks}
              events={analyticsEvents}
              today={today}
              weeklyGoal={weeklyGoal}
              hasData={tasks.length > 0 || events.length > 0}
              scopeTags={activeTags}
              startDate={startDate}
              restDays={restDays}
              onGoalChange={setWeeklyGoal}
              onClearScope={() => setSelectedTags([])}
              onStartFresh={() => setStartDate(today)}
              onRestoreHistory={() => setStartDate(null)}
              onRebuildHistory={rebuildHistory}
              onToggleRestDay={() => toggleRestDay(today)}
              onClearRestDays={clearRestDays}
              onEdit={(id) => setDialog({ mode: 'edit', id })}
              onToggle={toggle}
              onNewTask={startNewTask}
            />
          )}

          <footer className="mt-4 flex flex-wrap items-center justify-between gap-3 px-1 text-[11px] text-faint">
            <p>
              <span className="lg:hidden">Saved in this browser only. </span>
              {view === 'list' ? (
                <span className="hidden sm:inline">
                  Press N for a new task, / to search.
                </span>
              ) : view === 'analytics' ? (
                <span className="hidden sm:inline">
                  Press A for analytics. Streaks and goals stay on this device.
                </span>
              ) : (
                <span className="hidden sm:inline">
                  Click a day for its tasks; use + on a day to add.
                </span>
              )}
            </p>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setSettingsOpen(true)}
                className="rounded-md px-1.5 py-0.5 transition-colors hover:bg-hover hover:text-muted"
              >
                Settings
              </button>
              {doneCount > 0 && (
                <button
                  type="button"
                  onClick={clearCompleted}
                  className="rounded-md px-1.5 py-0.5 transition-colors hover:bg-hover hover:text-muted"
                >
                  Clear completed
                </button>
              )}
            </div>
          </footer>
        </main>
      </div>

      {dialog?.mode === 'create' && (
        <TaskSheet
          key={`create-${dialog.dueDate ?? 'none'}`}
          mode="create"
          initialDueDate={dialog.dueDate}
          onClose={() => setDialog(null)}
          onCreate={handleCreate}
        />
      )}

      {dialog?.mode === 'edit' && editingTask && (
        <TaskSheet
          key={editingTask.id}
          mode="edit"
          task={editingTask}
          onClose={() => setDialog(null)}
          onAutosave={(fields) => editTask(editingTask.id, fields)}
          onAddComment={(body) => comment(editingTask.id, body)}
          onDelete={removeTask}
        />
      )}

      {settingsOpen && (
        <SettingsDialog
          tasks={tasks}
          events={events}
          saving={saving}
          lastSavedAt={lastSavedAt}
          onImport={(nextTasks, nextEvents) => {
            // Imported history should be visible, not hidden by an old window.
            setStartDate(null)
            clearRestDays()
            replaceAll(nextTasks, nextEvents)
          }}
          onClose={() => setSettingsOpen(false)}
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
