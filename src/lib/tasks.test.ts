import { describe, expect, it } from 'vitest'
import type { Task, TaskFields } from '../types'
import {
  appendComment,
  collectTagCounts,
  createTask,
  filterTasks,
  groupTasks,
  isTask,
  normalizeTags,
  sortTasks,
  toggleTask,
  updateTask,
} from './tasks'

const base: TaskFields = {
  title: 'Ship the thing',
  priority: 'medium',
  dueDate: null,
  tags: [],
  recurrence: 'none',
  bio: '',
}

function task(overrides: Partial<Task> = {}): Task {
  return {
    ...createTask(base, new Date('2026-11-28T10:00:00Z')),
    ...overrides,
  }
}

describe('normalizeTags', () => {
  it('trims, dedupes case-insensitively, and caps the list', () => {
    expect(normalizeTags(' #Work, work , Home,,  #  ')).toEqual(['Work', 'Home'])
    expect(normalizeTags('a,b,c,d,e,f,g')).toHaveLength(6)
  })
})

describe('createTask', () => {
  it('drops recurrence when there is no due date', () => {
    const created = createTask({ ...base, recurrence: 'daily' })
    expect(created.recurrence).toBe('none')
    expect(created.completed).toBe(false)
  })

  it('normalizes whitespace in the title', () => {
    expect(createTask({ ...base, title: '  two   words ' }).title).toBe('two words')
  })

  it('keeps bio lines while trimming outer space', () => {
    const created = createTask({
      ...base,
      bio: '  Goal:\r\nfirst\r\nsecond  ',
    })
    expect(created.bio).toBe('Goal:\nfirst\nsecond')
  })
})

describe('toggleTask', () => {
  it('rolls a repeating task forward instead of completing it', () => {
    const repeating = task({ dueDate: '2026-11-26', recurrence: 'daily' })
    const result = toggleTask(repeating, '2026-11-28', new Date('2026-11-28T12:00:00Z'))
    expect(result.rolledTo).toBe('2026-11-29')
    expect(result.task.completed).toBe(false)
    expect(result.task.dueDate).toBe('2026-11-29')
  })

  it('completes and uncompletes a normal task', () => {
    const normal = task()
    const done = toggleTask(normal, '2026-11-28', new Date('2026-11-28T12:00:00Z'))
    expect(done.task.completed).toBe(true)
    expect(done.task.completedAt).toBeTruthy()
    const undone = toggleTask(done.task, '2026-11-28', new Date('2026-11-28T12:01:00Z'))
    expect(undone.task.completed).toBe(false)
    expect(undone.task.completedAt).toBeNull()
  })
})

describe('filterTasks', () => {
  const tasks = [
    task({ title: 'Buy milk', tags: ['Errand'], completed: false }),
    task({ title: 'Write report', tags: ['Work'], completed: true }),
  ]

  it('filters by status, text, and tag together', () => {
    expect(filterTasks(tasks, { status: 'active', query: 'milk', tags: [] })).toHaveLength(1)
    expect(filterTasks(tasks, { status: 'done', query: '', tags: ['work'] })).toHaveLength(1)
    expect(filterTasks(tasks, { status: 'all', query: 'zzz', tags: [] })).toHaveLength(0)
  })

  it('requires every selected tag and returns nothing for impossible combinations', () => {
    const tagged = [
      task({ title: 'Both', tags: ['Work', 'Urgent'] }),
      task({ title: 'One', tags: ['Work'] }),
    ]

    expect(
      filterTasks(tagged, { status: 'all', query: '', tags: ['work', 'urgent'] }),
    ).toHaveLength(1)
    expect(
      filterTasks(tagged, { status: 'all', query: '', tags: ['work', 'home'] }),
    ).toHaveLength(0)
  })
})

describe('sortTasks', () => {
  it('puts open tasks first, ordered by priority then due date', () => {
    const sorted = sortTasks([
      task({ title: 'low urgent', dueDate: '2026-11-29', priority: 'low' }),
      task({ title: 'high no due', priority: 'high' }),
      task({ title: 'high dated', dueDate: '2026-12-05', priority: 'high' }),
      task({ title: 'done', completed: true, completedAt: '2026-11-28T09:00:00Z' }),
    ])
    expect(sorted.map((t) => t.title)).toEqual([
      'high dated',
      'high no due',
      'low urgent',
      'done',
    ])
  })
})

describe('groupTasks', () => {
  it('buckets by relative date and keeps priority order inside groups', () => {
    const today = '2026-11-28'
    const grouped = groupTasks(
      [
        task({ title: 'overdue', dueDate: '2026-11-20' }),
        task({ title: 'today high', dueDate: today, priority: 'high' }),
        task({ title: 'today low', dueDate: today, priority: 'low' }),
        task({ title: 'tomorrow', dueDate: '2026-11-29' }),
        task({ title: 'later', dueDate: '2026-12-10' }),
        task({ title: 'someday' }),
        task({
          title: 'done',
          dueDate: today,
          completed: true,
          completedAt: '2026-11-28T10:00:00Z',
        }),
      ],
      today,
    )

    expect(grouped.map((group) => group.id)).toEqual([
      'overdue',
      'today',
      'tomorrow',
      'upcoming',
      'someday',
      'done',
    ])
    expect(grouped[1]?.tasks.map((item) => item.title)).toEqual([
      'today high',
      'today low',
    ])
  })

  it('omits empty groups', () => {
    expect(groupTasks([task({ title: 'today', dueDate: '2026-11-28' })], '2026-11-28')).toEqual([
      {
        id: 'today',
        label: 'Today',
        tasks: [expect.objectContaining({ title: 'today' })],
      },
    ])
  })
})

describe('collectTagCounts', () => {
  it('dedupes case-insensitively, counts, and sorts', () => {
    expect(
      collectTagCounts([task({ tags: ['Work', 'home'] }), task({ tags: ['work'] })]),
    ).toEqual([
      { tag: 'home', count: 1 },
      { tag: 'Work', count: 2 },
    ])
  })
})

describe('appendComment', () => {
  it('appends a trimmed comment with a timestamp', () => {
    const updated = appendComment(task(), '  Looks good  ', new Date('2026-11-28T12:00:00Z'))
    expect(updated?.comments).toHaveLength(1)
    expect(updated?.comments[0]?.body).toBe('Looks good')
    expect(updated?.comments[0]?.createdAt).toBe('2026-11-28T12:00:00.000Z')
  })

  it('rejects blank comments', () => {
    expect(appendComment(task(), '   ')).toBeNull()
  })
})

describe('updateTask', () => {
  it('keeps the original title when the edit is blank', () => {
    const original = task({ title: 'Keep me' })
    expect(updateTask(original, { ...base, title: '   ' }).title).toBe('Keep me')
  })
})

describe('isTask', () => {
  it('rejects malformed records', () => {
    expect(isTask(task())).toBe(true)
    expect(isTask({ ...task(), priority: 'urgent' })).toBe(false)
    expect(isTask({ ...task(), dueDate: '28-11-2026' })).toBe(false)
    expect(isTask({ ...task(), comments: 'nope' })).toBe(false)
    expect(isTask({ ...task(), bio: 42 })).toBe(false)
    expect(isTask(null)).toBe(false)
  })

  it('accepts legacy records without bio or comments', () => {
    const legacy: Record<string, unknown> = { ...task() }
    delete legacy.comments
    delete legacy.bio
    expect(isTask(legacy)).toBe(true)
  })
})
