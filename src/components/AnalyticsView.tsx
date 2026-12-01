import { useMemo, useState, type ReactNode } from 'react'
import { MAX_WEEKLY_GOAL, MIN_WEEKLY_GOAL } from '../hooks/useWeeklyGoal'
import { summarize, type Achievement, type DayActivity } from '../lib/analytics'
import { cx } from '../lib/cx'
import { formatDue } from '../lib/date'
import type { Task, TaskEvent } from '../types'
import { HistoryDialog } from './HistoryDialog'
import { Icon, type IconName } from './Icon'

interface AnalyticsViewProps {
  tasks: Task[]
  events: TaskEvent[]
  today: string
  weeklyGoal: number
  hasData: boolean
  scopeTags: string[]
  startDate: string | null
  restDays: string[]
  onGoalChange: (next: number) => void
  onClearScope: () => void
  onStartFresh: () => void
  onRestoreHistory: () => void
  onRebuildHistory: () => void
  onToggleRestDay: () => void
  onClearRestDays: () => void
  onEdit: (id: string) => void
  onToggle: (id: string) => void
  onNewTask: () => void
}

const TONE: Record<'accent' | 'high' | 'medium' | 'low', string> = {
  accent: 'text-accent bg-accent/10',
  high: 'text-high bg-high/10',
  medium: 'text-medium bg-medium/10',
  low: 'text-low bg-low/10',
}

function StatCard({
  label,
  value,
  hint,
  icon,
  tone = 'accent',
}: {
  label: string
  value: string
  hint: ReactNode
  icon: IconName
  tone?: keyof typeof TONE
}) {
  return (
    <div className="rounded-card border border-line bg-surface p-4 shadow-lift">
      <div className="flex items-center justify-between gap-2">
        <p className="text-[10px] font-medium uppercase tracking-wider text-faint">{label}</p>
        <span className={cx('grid size-7 place-items-center rounded-md', TONE[tone])}>
          <Icon name={icon} className="size-3.5" />
        </span>
      </div>
      <p className="tabular mt-2 text-2xl font-semibold leading-none tracking-tight text-ink">
        {value}
      </p>
      <p className="mt-1.5 text-[11px] leading-relaxed text-muted">{hint}</p>
    </div>
  )
}

function SectionCard({
  title,
  description,
  action,
  children,
  className,
}: {
  title: string
  description?: string
  action?: ReactNode
  children: ReactNode
  className?: string
}) {
  const id = `analytics-${title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`
  return (
    <section
      aria-labelledby={id}
      className={cx(
        'rounded-card border border-line bg-surface p-4 shadow-lift',
        className,
      )}
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 id={id} className="text-sm font-semibold tracking-tight text-ink">
            {title}
          </h2>
          {description && (
            <p className="mt-0.5 text-[11px] leading-relaxed text-faint">{description}</p>
          )}
        </div>
        {action}
      </div>
      <div className="mt-3">{children}</div>
    </section>
  )
}

function GoalRing({ percent }: { percent: number }) {
  return (
    <div className="relative grid size-24 shrink-0 place-items-center">
      <svg
        viewBox="0 0 36 36"
        className="absolute inset-0 size-full -rotate-90"
        role="img"
        aria-label={`${percent}% of the weekly goal complete`}
      >
        <circle
          cx="18"
          cy="18"
          r="15.5"
          fill="none"
          strokeWidth="3"
          style={{ stroke: 'var(--color-line)' }}
        />
        <circle
          cx="18"
          cy="18"
          r="15.5"
          fill="none"
          strokeWidth="3"
          strokeLinecap="round"
          pathLength={100}
          strokeDasharray={`${percent} 100`}
          style={{ stroke: 'var(--color-accent)' }}
        />
      </svg>
      <span className="tabular text-xl font-semibold text-ink">{percent}%</span>
    </div>
  )
}

function ActivityChart({ series, today }: { series: DayActivity[]; today: string }) {
  const max = Math.max(1, ...series.map((day) => Math.max(day.completed, day.created)))
  return (
    <figure>
      <div className="overflow-x-auto pb-1">
        <div className="flex min-w-[420px] items-end gap-1.5">
          {series.map((day) => {
            const completedHeight =
              day.completed === 0 ? '2px' : `${Math.max(6, (day.completed / max) * 100)}%`
            const createdHeight =
              day.created === 0 ? '2px' : `${Math.max(6, (day.created / max) * 100)}%`
            return (
              <div
                key={day.date}
                className="flex min-w-5 flex-1 flex-col items-center gap-1"
                title={`${formatDue(day.date, today)}: ${day.completed} completed, ${day.created} added`}
              >
                <div
                  className="flex h-28 w-full items-end justify-center gap-0.5"
                  role="img"
                  aria-label={`${formatDue(day.date, today)}: ${day.completed} completed, ${day.created} added`}
                >
                  <span
                    className="w-1.5 rounded-t-sm bg-accent/85 transition-[height] duration-500"
                    style={{ height: completedHeight }}
                  />
                  <span
                    className="w-1 rounded-t-sm bg-line-strong"
                    style={{ height: createdHeight }}
                  />
                </div>
                <span
                  className={cx(
                    'tabular text-[9px]',
                    day.date === today ? 'font-semibold text-accent' : 'text-faint',
                  )}
                >
                  {day.date === today ? 'Today' : Number(day.date.slice(8, 10))}
                </span>
              </div>
            )
          })}
        </div>
      </div>
      <figcaption className="mt-3 flex items-center gap-3 text-[10px] text-faint">
        <span className="inline-flex items-center gap-1.5">
          <span className="size-1.5 rounded-full bg-accent/85" aria-hidden="true" />
          Completed
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="size-1.5 rounded-full bg-line-strong" aria-hidden="true" />
          Added
        </span>
      </figcaption>
    </figure>
  )
}

const HEAT_LEVEL = [
  'bg-hover',
  'bg-accent/20',
  'bg-accent/40',
  'bg-accent/65',
  'bg-accent/90',
]

function Heatmap({ heatmap, today }: { heatmap: DayActivity[]; today: string }) {
  const activeDays = heatmap.filter((day) => day.completed > 0).length
  return (
    <div>
      <div
        className="grid grid-cols-7 gap-1.5"
        role="group"
        aria-label={`Completion heatmap for the last ${heatmap.length} days. ${activeDays} active days.`}
      >
        {heatmap.map((day) => {
          const level = Math.min(4, day.completed)
          return (
            <span
              key={day.date}
              role="img"
              title={`${formatDue(day.date, today)}: ${day.completed} completed`}
              aria-label={`${formatDue(day.date, today)}: ${day.completed} completed`}
              className={cx(
                'aspect-square rounded-[3px] transition-colors',
                HEAT_LEVEL[level] ?? HEAT_LEVEL[0],
                day.date === today && 'ring-1 ring-accent/60 ring-offset-1 ring-offset-surface',
              )}
            />
          )
        })}
      </div>
      <div className="mt-3 flex items-center justify-between gap-2 text-[10px] text-faint">
        <span>{activeDays} active days in the last {heatmap.length}</span>
        <span className="flex items-center gap-1">
          Less
          {HEAT_LEVEL.map((level) => (
            <span key={level} className={cx('size-2.5 rounded-[2px]', level)} aria-hidden="true" />
          ))}
          More
        </span>
      </div>
    </div>
  )
}

function AchievementCard({ item }: { item: Achievement }) {
  const percent = Math.min(100, Math.round((item.progress / item.target) * 100))
  return (
    <li
      className={cx(
        'rounded-control border p-2.5 transition-colors',
        item.unlocked
          ? 'border-accent/30 bg-accent/[0.06]'
          : 'border-line bg-canvas/40',
      )}
    >
      <div className="flex items-start gap-2">
        <span
          className={cx(
            'mt-0.5 grid size-7 shrink-0 place-items-center rounded-md',
            item.unlocked ? 'bg-accent/15 text-accent' : 'bg-hover text-faint',
          )}
        >
          <Icon name={item.unlocked ? 'trophy' : 'target'} className="size-3.5" />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex items-baseline justify-between gap-2">
            <p
              className={cx(
                'truncate text-xs font-medium',
                item.unlocked ? 'text-ink' : 'text-muted',
              )}
            >
              {item.title}
            </p>
            <span className="tabular shrink-0 text-[10px] text-faint">
              {item.progress}/{item.target}
            </span>
          </div>
          <p className="mt-0.5 text-[10.5px] leading-relaxed text-faint">
            {item.description}
          </p>
          <div
            className="mt-1.5 h-1 overflow-hidden rounded-full bg-line"
            role="progressbar"
            aria-label={`${item.title} progress`}
            aria-valuemin={0}
            aria-valuemax={item.target}
            aria-valuenow={Math.min(item.progress, item.target)}
          >
            <div
              className={cx(
                'h-full rounded-full transition-[width] duration-500',
                item.unlocked ? 'bg-accent' : 'bg-line-strong',
              )}
              style={{ width: `${percent}%` }}
            />
          </div>
        </div>
      </div>
    </li>
  )
}

function FocusRow({
  task,
  today,
  onEdit,
  onToggle,
}: {
  task: Task
  today: string
  onEdit: (id: string) => void
  onToggle: (id: string) => void
}) {
  const overdue = task.dueDate !== null && task.dueDate < today
  return (
    <li className="flex items-center gap-2 rounded-control border border-line bg-canvas/40 p-1.5">
      <button
        type="button"
        role="checkbox"
        aria-checked={task.completed}
        aria-label={`Mark "${task.title}" as done`}
        onClick={() => onToggle(task.id)}
        className="grid size-6 shrink-0 place-items-center rounded border border-line-strong text-transparent transition-colors hover:border-accent/70 hover:bg-accent/10"
      >
        <Icon name="check" strokeWidth={3} className="size-3" />
      </button>
      <button
        type="button"
        onClick={() => onEdit(task.id)}
        className="flex min-w-0 flex-1 items-center gap-2 text-left"
      >
        <span className="truncate text-xs text-ink">{task.title}</span>
      </button>
      {task.dueDate && (
        <span
          className={cx(
            'tabular shrink-0 text-[10px]',
            overdue ? 'font-medium text-danger' : 'text-faint',
          )}
        >
          {overdue ? 'Overdue' : formatDue(task.dueDate, today)}
        </span>
      )}
    </li>
  )
}

export function AnalyticsView({
  tasks,
  events,
  today,
  weeklyGoal,
  hasData,
  scopeTags,
  startDate,
  restDays,
  onGoalChange,
  onClearScope,
  onStartFresh,
  onRestoreHistory,
  onRebuildHistory,
  onToggleRestDay,
  onClearRestDays,
  onEdit,
  onToggle,
  onNewTask,
}: AnalyticsViewProps) {
  const [historyOpen, setHistoryOpen] = useState(false)
  const restToday = restDays.includes(today)
  const data = useMemo(
    () => summarize(tasks, events, today, weeklyGoal, { startDate, restDays }),
    [tasks, events, today, weeklyGoal, startDate, restDays],
  )

  if (tasks.length === 0 && events.length === 0) {
    const noData = !hasData
    return (
      <section
        aria-labelledby="analytics-empty-title"
        className="rounded-card border border-line bg-surface px-6 py-14 text-center shadow-lift [animation:rise_180ms_ease-out]"
      >
        <Icon name={noData ? 'chart' : 'tag'} className="mx-auto size-6 text-accent" />
        <h2 id="analytics-empty-title" className="mt-3 text-sm font-medium text-ink">
          {noData ? 'No numbers yet.' : 'Nothing matches these tags.'}
        </h2>
        <p className="mx-auto mt-1 max-w-sm text-xs leading-relaxed text-muted">
          {noData
            ? 'Add a task and complete it. Your streak, weekly goal, on-time rate, and achievements grow from what you do here.'
            : `No tasks carry ${scopeTags.map((tag) => `#${tag}`).join(' and ')}. Clear the tag filter to see the full picture.`}
        </p>
        <button
          type="button"
          onClick={noData ? onNewTask : onClearScope}
          className="mt-4 h-8 rounded-control border border-line-strong px-3 text-xs text-ink transition-colors hover:bg-hover"
        >
          {noData ? 'Add your first task' : 'Clear tags'}
        </button>
      </section>
    )
  }

  const bestWeekday = data.weekdays.reduce(
    (best, day) => (day.count > best.count ? day : best),
    data.weekdays[0] ?? { label: '—', count: 0 },
  )
  const unlocked = data.achievements.filter((item) => item.unlocked).length
  const momentumLabel =
    data.momentum >= 75 ? 'On a roll' : data.momentum >= 45 ? 'Building' : 'Steady start'

  const narrative = [
    data.streak.current > 1
      ? `You are on a ${data.streak.current}-day streak.`
      : data.streak.todayDone > 0
        ? 'Today is already marked done.'
        : 'One completion starts today’s streak.',
    data.overdue > 0
      ? `${data.overdue} overdue ${data.overdue === 1 ? 'task needs' : 'tasks need'} attention.`
      : 'No overdue tasks.',
    bestWeekday.count > 0 ? `${bestWeekday.label} is your strongest day.` : '',
    data.onTime.total > 0
      ? `${Math.round(data.onTime.rate * 100)}% of dated work finished on time.`
      : '',
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <div className="space-y-4 [animation:rise_180ms_ease-out]">
      <header className="flex flex-wrap items-end justify-between gap-3 px-1">
        <div>
          <p className="text-[10px] font-medium uppercase tracking-[0.14em] text-faint">
            Your rhythm
          </p>
          <h2 className="mt-1 text-lg font-semibold tracking-tight text-ink">Analytics</h2>
          <p className="mt-1 max-w-2xl text-[11px] leading-relaxed text-muted">{narrative}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {scopeTags.length > 0 && (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-accent/30 bg-accent/[0.06] px-2.5 py-1 text-[10px] text-accent">
              Filtered by {scopeTags.map((tag) => `#${tag}`).join(' + ')}
              <button
                type="button"
                onClick={onClearScope}
                className="rounded px-0.5 text-[10px] text-accent/80 transition-colors hover:text-accent"
              >
                Clear
              </button>
            </span>
          )}
          {startDate && (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-line px-2.5 py-1 text-[10px] text-muted">
              Since {formatDue(startDate, today)}
            </span>
          )}
          <button
            type="button"
            aria-pressed={restToday}
            onClick={onToggleRestDay}
            className={cx(
              'inline-flex h-7 items-center gap-1.5 rounded-full border px-2.5 text-[10px] transition-colors',
              restToday
                ? 'border-accent/40 bg-accent/10 text-accent'
                : 'border-line text-muted hover:border-line-strong hover:text-ink',
            )}
          >
            <Icon name="flame" className="size-3" />
            Rest day
          </button>
          <button
            type="button"
            onClick={() => setHistoryOpen(true)}
            aria-label="Open analytics history and reset options"
            className="inline-flex h-7 items-center gap-1.5 rounded-full border border-line px-2.5 text-[10px] text-muted transition-colors hover:border-line-strong hover:text-ink"
          >
            <Icon name="clock" className="size-3" />
            History
          </button>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-line px-2.5 py-1 text-[10px] text-faint">
            <span className="size-1.5 rounded-full bg-low" aria-hidden="true" />
            Computed on this device
          </span>
        </div>
      </header>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard
          label="Open"
          value={String(data.open)}
          hint={
            <>
              {data.overdue} overdue · {data.dueToday} due today
            </>
          }
          icon="list"
          tone={data.overdue > 0 ? 'high' : 'accent'}
        />
        <StatCard
          label="Done this week"
          value={String(data.weekly.completed)}
          hint={
            <>
              Goal {data.weekly.goal} · {data.weekly.remaining} to go
            </>
          }
          icon="check"
          tone="low"
        />
        <StatCard
          label="Streak"
          value={`${data.streak.current}d`}
          hint={
            restToday ? (
              <>Rest day today · best {data.streak.best}d</>
            ) : (
              <>
                Best {data.streak.best}d · {data.todayCompleted} today
              </>
            )
          }
          icon="flame"
          tone="medium"
        />
        <StatCard
          label="Momentum"
          value={String(data.momentum)}
          hint={
            <>
              {momentumLabel} · {Math.round(data.completionRate * 100)}% of tasks done
            </>
          }
          icon="spark"
          tone="accent"
        />
      </div>

      <div className="grid gap-3 lg:grid-cols-[1.7fr_1fr]">
        <SectionCard
          title="Last 14 days"
          description="Completions against new tasks, day by day."
        >
          <ActivityChart series={data.series} today={today} />
        </SectionCard>

        <SectionCard
          title="Weekly goal"
          description="A calm target, not a quota."
          action={
            <span className="tabular text-[10px] text-faint">
              {data.weekly.completed} / {data.weekly.goal}
            </span>
          }
        >
          <div className="flex items-center gap-4">
            <GoalRing percent={data.weekly.percent} />
            <div className="min-w-0 flex-1">
              <p className="text-xs leading-relaxed text-muted">
                {data.weekly.remaining === 0
                  ? 'Goal reached. Anything more is a bonus.'
                  : `${data.weekly.remaining} more ${data.weekly.remaining === 1 ? 'completion' : 'completions'} this week.`}
              </p>
              <div className="mt-3 flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => onGoalChange(data.weekly.goal - 1)}
                  disabled={data.weekly.goal <= MIN_WEEKLY_GOAL}
                  aria-label="Lower weekly goal"
                  className="grid size-7 place-items-center rounded-md border border-line text-faint transition-colors hover:border-line-strong hover:text-ink disabled:cursor-not-allowed disabled:opacity-35 disabled:hover:border-line disabled:hover:text-faint"
                >
                  <span aria-hidden="true">−</span>
                </button>
                <span className="tabular min-w-10 text-center text-xs text-ink">
                  {data.weekly.goal}
                </span>
                <button
                  type="button"
                  onClick={() => onGoalChange(data.weekly.goal + 1)}
                  disabled={data.weekly.goal >= MAX_WEEKLY_GOAL}
                  aria-label="Raise weekly goal"
                  className="grid size-7 place-items-center rounded-md border border-line text-faint transition-colors hover:border-line-strong hover:text-ink disabled:cursor-not-allowed disabled:opacity-35 disabled:hover:border-line disabled:hover:text-faint"
                >
                  <span aria-hidden="true">+</span>
                </button>
                <span className="ml-1 text-[10px] text-faint">per week</span>
              </div>
              <div
                className="mt-3 h-1.5 overflow-hidden rounded-full bg-line"
                role="progressbar"
                aria-label="Weekly goal progress"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={data.weekly.percent}
              >
                <div
                  className="h-full rounded-full bg-accent transition-[width] duration-500"
                  style={{ width: `${data.weekly.percent}%` }}
                />
              </div>
            </div>
          </div>
        </SectionCard>
      </div>

      <div className="grid gap-3 lg:grid-cols-[1.4fr_1fr]">
        <SectionCard
          title="Completion heatmap"
          description="Five weeks of follow-through. Darker means more."
        >
          <Heatmap heatmap={data.heatmap} today={today} />
        </SectionCard>

        <SectionCard title="Priority mix" description="Open work by priority.">
          <ul className="space-y-2.5">
            {data.priorities.map((item) => {
              const max = Math.max(1, ...data.priorities.map((entry) => entry.total))
              return (
                <li key={item.priority}>
                  <div className="flex items-baseline justify-between gap-2 text-[11px]">
                    <span className="text-muted">{item.label}</span>
                    <span className="tabular text-faint">
                      {item.open} open · {item.done} done
                    </span>
                  </div>
                  <div className="mt-1 h-2 overflow-hidden rounded-full bg-line">
                    <div
                      className={cx(
                        'h-full rounded-full',
                        item.priority === 'high'
                          ? 'bg-high'
                          : item.priority === 'medium'
                            ? 'bg-medium'
                            : 'bg-low',
                      )}
                      style={{ width: `${(item.total / max) * 100}%` }}
                    />
                  </div>
                </li>
              )
            })}
          </ul>
        </SectionCard>
      </div>

      <div className="grid gap-3 lg:grid-cols-2">
        <SectionCard title="Weekday rhythm" description="Completions over the last 28 days.">
          <ul className="space-y-1.5">
            {data.weekdays.map((day) => {
              const max = Math.max(1, ...data.weekdays.map((entry) => entry.count))
              return (
                <li key={day.label} className="flex items-center gap-2">
                  <span className="w-7 text-[10px] text-faint">{day.label}</span>
                  <div className="h-2 flex-1 overflow-hidden rounded-full bg-line">
                    <div
                      className="h-full rounded-full bg-accent/70"
                      style={{ width: `${(day.count / max) * 100}%` }}
                    />
                  </div>
                  <span className="tabular w-5 text-right text-[10px] text-faint">
                    {day.count}
                  </span>
                </li>
              )
            })}
          </ul>
        </SectionCard>

        <SectionCard title="Tag spread" description="Where your tasks live.">
          {data.tags.length === 0 ? (
            <p className="py-4 text-center text-xs text-faint">No tags yet.</p>
          ) : (
            <ul className="space-y-2">
              {data.tags.map((item) => {
                const max = Math.max(1, ...data.tags.map((entry) => entry.total))
                const openShare = item.total === 0 ? 0 : (item.open / item.total) * 100
                return (
                  <li key={item.tag} className="flex items-center gap-2">
                    <span className="w-24 truncate text-[11px] text-muted">#{item.tag}</span>
                    <div className="flex h-2 flex-1 overflow-hidden rounded-full bg-line">
                      <span
                        className="h-full bg-accent/80"
                        style={{ width: `${(item.total / max) * openShare}%` }}
                      />
                      <span
                        className="h-full bg-line-strong"
                        style={{
                          width: `${(item.total / max) * (100 - openShare)}%`,
                        }}
                      />
                    </div>
                    <span className="tabular w-6 text-right text-[10px] text-faint">
                      {item.total}
                    </span>
                  </li>
                )
              })}
            </ul>
          )}
        </SectionCard>
      </div>

      <div className="grid gap-3 lg:grid-cols-[1.5fr_1fr]">
        <SectionCard
          title="Achievements"
          description={`${unlocked} of ${data.achievements.length} unlocked.`}
          action={
            <span className="inline-flex items-center gap-1 text-[10px] text-faint">
              <Icon name="trophy" className="size-3" />
              {unlocked}
            </span>
          }
        >
          <ul className="grid gap-2 sm:grid-cols-2">
            {data.achievements.map((item) => (
              <AchievementCard key={item.id} item={item} />
            ))}
          </ul>
        </SectionCard>

        <div className="space-y-3">
          <SectionCard
            title="Today's focus"
            description="The three tasks that matter now."
          >
            {data.focus.length === 0 ? (
              <p className="py-3 text-center text-xs text-faint">
                Nothing urgent. Enjoy the clear slate.
              </p>
            ) : (
              <ul className="space-y-1.5">
                {data.focus.map((task) => (
                  <FocusRow
                    key={task.id}
                    task={task}
                    today={today}
                    onEdit={onEdit}
                    onToggle={onToggle}
                  />
                ))}
              </ul>
            )}
          </SectionCard>

          <SectionCard title="On-time rate" description="Dated work completed by its due date.">
            <div className="flex items-end justify-between gap-3">
              <p className="tabular text-2xl font-semibold leading-none text-ink">
                {data.onTime.total === 0 ? '—' : `${Math.round(data.onTime.rate * 100)}%`}
              </p>
              <p className="text-right text-[10.5px] leading-relaxed text-faint">
                {data.onTime.total === 0
                  ? 'No dated completions yet.'
                  : `${data.onTime.onTime} on time · ${data.onTime.late} late`}
              </p>
            </div>
            <div
              className="mt-3 h-1.5 overflow-hidden rounded-full bg-line"
              role="progressbar"
              aria-label="On-time completion rate"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round(data.onTime.rate * 100)}
            >
              <div
                className="h-full rounded-full bg-low"
                style={{ width: `${Math.round(data.onTime.rate * 100)}%` }}
              />
            </div>
            <p className="mt-3 flex items-center gap-1.5 text-[10px] text-faint">
              <Icon name="clock" className="size-3" />
              {data.dueNext7} tasks due in the next 7 days
            </p>
            <p className="mt-1.5 text-[10px] leading-relaxed text-faint">
              Late is still progress. A late completion counts toward your streak.
            </p>
          </SectionCard>
        </div>
      </div>

      {historyOpen && (
        <HistoryDialog
          startDate={startDate}
          restDays={restDays}
          today={today}
          onStartFresh={onStartFresh}
          onRestore={onRestoreHistory}
          onRebuild={onRebuildHistory}
          onToggleRestDay={onToggleRestDay}
          onClearRestDays={onClearRestDays}
          onClose={() => setHistoryOpen(false)}
        />
      )}
    </div>
  )
}
