import { formatDue, isOverdue } from '../lib/date'
import { cx } from '../lib/cx'
import { PRIORITY_LABEL, RECURRENCE_LABEL, type Task } from '../types'
import { Icon } from './Icon'
import { TaskLogo } from './TaskIcon'

interface TaskItemProps {
  task: Task
  today: string
  onToggle: (id: string) => void
  onEdit: (id: string) => void
  onDelete: (id: string) => void
  onTagClick: (tag: string) => void
}

const DOT: Record<Task['priority'], string> = {
  low: 'bg-low',
  medium: 'bg-medium',
  high: 'bg-high',
}

export function TaskItem({
  task,
  today,
  onToggle,
  onEdit,
  onDelete,
  onTagClick,
}: TaskItemProps) {
  const overdue = !task.completed && task.dueDate !== null && isOverdue(task.dueDate, today)
  const dueToday = !task.completed && task.dueDate === today

  return (
    <li className="group flex gap-3 px-4 py-3.5 transition-colors hover:bg-hover/50 [animation:rise_200ms_ease-out]">
      <button
        type="button"
        role="checkbox"
        aria-checked={task.completed}
        aria-label={
          task.completed ? `Mark "${task.title}" as not done` : `Mark "${task.title}" as done`
        }
        onClick={() => onToggle(task.id)}
        className={cx(
          'mt-0.5 grid size-6 shrink-0 place-items-center rounded-md border transition-all duration-150 active:scale-90',
          task.completed
            ? 'border-accent bg-accent'
            : 'border-line-strong hover:border-accent/70 hover:bg-accent/10',
        )}
      >
        <Icon
          name="check"
          strokeWidth={3}
          className={cx(
            'size-4 transition-opacity',
            task.completed ? 'text-accent-ink opacity-100' : 'opacity-0',
          )}
        />
      </button>

      <div className="min-w-0 flex-1">
        <div className="flex items-start gap-2">
          {task.icon && (
            <TaskLogo
              id={task.icon}
              className={cx(
                'mt-0.5 size-4 shrink-0',
                task.completed ? 'text-faint' : 'text-accent',
              )}
            />
          )}
          <button
            type="button"
            onClick={() => onEdit(task.id)}
            className={cx(
              'min-w-0 break-words text-left text-[15px] leading-snug transition-colors hover:text-accent-strong',
              task.completed && 'text-faint line-through decoration-faint/60',
            )}
          >
            {task.title}
          </button>

          <div className="ml-auto flex shrink-0 items-center gap-0.5 opacity-0 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100 max-sm:opacity-100">
            <button
              type="button"
              onClick={() => onEdit(task.id)}
              aria-label={`Edit "${task.title}"`}
              className="grid size-7 place-items-center rounded-md text-faint transition-colors hover:bg-hover hover:text-ink"
            >
              <Icon name="pencil" className="size-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onDelete(task.id)}
              aria-label={`Delete "${task.title}"`}
              className="grid size-7 place-items-center rounded-md text-faint transition-colors hover:bg-high/15 hover:text-danger"
            >
              <Icon name="trash" className="size-3.5" />
            </button>
          </div>
        </div>

        {task.bio && (
          <p
            className={cx(
              'mt-0.5 line-clamp-1 text-xs text-faint',
              task.completed && 'opacity-60',
            )}
          >
            {task.bio.replace(/^\s*[-•]\s+/gm, '').replace(/\n+/g, ' · ')}
          </p>
        )}

        <div
          className={cx(
            'mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted',
            task.completed && 'opacity-55',
          )}
        >
          <span className="inline-flex items-center gap-1.5" title={`${PRIORITY_LABEL[task.priority]} priority`}>
            <span className={cx('size-1.5 rounded-full', DOT[task.priority])} aria-hidden="true" />
            {PRIORITY_LABEL[task.priority]}
          </span>

          {task.dueDate && (
            <span
              className={cx(
                'tabular inline-flex items-center gap-1.5',
                overdue && 'text-danger',
                dueToday && 'text-accent',
              )}
              title={`Due ${formatDue(task.dueDate, today)}`}
            >
              <Icon name="calendar" className="size-3.5" />
              {overdue && <span className="font-medium">Overdue ·</span>}
              {formatDue(task.dueDate, today)}
            </span>
          )}

          {task.recurrence !== 'none' && (
            <span
              className="inline-flex items-center gap-1.5"
              title={`Repeats ${RECURRENCE_LABEL[task.recurrence].toLowerCase()}`}
            >
              <Icon name="repeat" className="size-3.5" />
              {RECURRENCE_LABEL[task.recurrence]}
            </span>
          )}

          {task.tags.map((tag) => (
            <button
              key={tag}
              type="button"
              onClick={() => onTagClick(tag)}
              aria-label={`Filter by tag ${tag}`}
              className="inline-flex h-6 items-center rounded-full border border-line px-2.5 text-[11px] text-muted transition-colors hover:border-line-strong hover:text-ink"
            >
              #{tag}
            </button>
          ))}
        </div>
      </div>
    </li>
  )
}
