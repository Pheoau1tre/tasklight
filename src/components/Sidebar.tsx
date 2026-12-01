import { useState } from 'react'
import type { TagCount } from '../lib/tasks'
import { cx } from '../lib/cx'
import type { ViewMode } from '../types'
import { Icon } from './Icon'

interface SidebarProps {
  view: ViewMode
  onViewChange: (view: ViewMode) => void
  tagCounts: TagCount[]
  activeTags: string[]
  onTagToggle: (tag: string) => void
  onClearTags: () => void
  openCount: number
  doneCount: number
  saving: boolean
  lastSavedAt: number | null
  onOpenSettings: () => void
}

const VIEWS: Array<{
  value: ViewMode
  label: string
  icon: 'list' | 'calendar' | 'chart'
}> = [
  { value: 'list', label: 'List', icon: 'list' },
  { value: 'calendar', label: 'Calendar', icon: 'calendar' },
  { value: 'analytics', label: 'Analytics', icon: 'chart' },
]

const TAG_LIMIT = 5

export function Sidebar({
  view,
  onViewChange,
  tagCounts,
  activeTags,
  onTagToggle,
  onClearTags,
  openCount,
  doneCount,
  saving,
  lastSavedAt,
  onOpenSettings,
}: SidebarProps) {
  const [showAllTags, setShowAllTags] = useState(false)
  const activeEntries = tagCounts.filter((item) =>
    activeTags.some((tag) => tag.toLowerCase() === item.tag.toLowerCase()),
  )
  const cappedTags = tagCounts.slice(0, TAG_LIMIT)
  const visibleTags = showAllTags
    ? tagCounts
    : [
        ...new Map(
          [...cappedTags, ...activeEntries].map((item) => [
            item.tag.toLowerCase(),
            item,
          ]),
        ).values(),
      ]

  return (
    <aside aria-label="Workspace" className="hidden w-56 shrink-0 lg:block">
      <div className="sticky top-8 space-y-7">
        <section>
          <p className="px-2 text-[10px] font-medium uppercase tracking-wider text-faint">
            Views
          </p>
          <nav aria-label="Views" className="mt-2 space-y-0.5">
            {VIEWS.map((item) => {
              const active = view === item.value
              return (
                <button
                  key={item.value}
                  type="button"
                  aria-current={active ? 'page' : undefined}
                  onClick={() => onViewChange(item.value)}
                  className={cx(
                    'flex h-8 w-full items-center gap-2 rounded-control px-2 text-[13px] transition-colors',
                    active
                      ? 'bg-raised text-ink'
                      : 'text-muted hover:bg-hover/60 hover:text-ink',
                  )}
                >
                  <Icon
                    name={item.icon}
                    className={cx('size-4', active ? 'text-accent' : 'text-faint')}
                  />
                  {item.label}
                </button>
              )
            })}
          </nav>
        </section>

        <section>
          <div className="flex items-center justify-between px-2">
            <p className="text-[10px] font-medium uppercase tracking-wider text-faint">Tags</p>
            {activeTags.length > 0 && (
              <button
                type="button"
                onClick={onClearTags}
                className="rounded px-1 text-[10px] text-muted transition-colors hover:text-ink"
              >
                Clear
              </button>
            )}
          </div>

          {tagCounts.length === 0 ? (
            <p className="mt-2 px-2 text-xs text-faint">No tags yet.</p>
          ) : (
            <div className="mt-2 space-y-0.5">
              {visibleTags.map(({ tag, count }) => {
                const active = activeTags.some(
                  (selected) => selected.toLowerCase() === tag.toLowerCase(),
                )
                return (
                  <button
                    key={tag}
                    type="button"
                    aria-pressed={active}
                    onClick={() => onTagToggle(tag)}
                    className={cx(
                      'flex h-7 w-full items-center gap-1.5 rounded-control px-2 text-xs transition-colors',
                      active
                        ? 'bg-accent/10 text-accent'
                        : 'text-muted hover:bg-hover/60 hover:text-ink',
                    )}
                  >
                    <span className="truncate">#{tag}</span>
                    <span className="tabular ml-auto text-[10px] text-faint">{count}</span>
                  </button>
                )
              })}
              {tagCounts.length > TAG_LIMIT && (
                <button
                  type="button"
                  onClick={() => setShowAllTags((open) => !open)}
                  className="flex h-7 w-full items-center rounded-control px-2 text-[11px] text-faint transition-colors hover:bg-hover/60 hover:text-ink"
                >
                  {showAllTags ? 'Show less' : `Show all (${tagCounts.length})`}
                </button>
              )}
            </div>
          )}
        </section>

        <section
          aria-label="Overview"
          className="rounded-card border border-line bg-surface p-3"
        >
          <p className="text-[10px] font-medium uppercase tracking-wider text-faint">
            Overview
          </p>
          <dl className="mt-2 space-y-1.5 text-xs">
            <div className="flex items-center justify-between">
              <dt className="text-muted">Open</dt>
              <dd className="tabular text-ink">{openCount}</dd>
            </div>
            <div className="flex items-center justify-between">
              <dt className="text-muted">Done</dt>
              <dd className="tabular text-ink">{doneCount}</dd>
            </div>
          </dl>
        </section>

        <div className="space-y-1 px-1">
          <p className="flex items-center gap-1.5 px-1 text-[11px] text-faint">
            <span
              className={cx(
                'size-1.5 rounded-full',
                saving ? 'animate-pulse bg-medium' : 'bg-low',
              )}
              aria-hidden="true"
            />
            {saving ? 'Saving…' : lastSavedAt ? 'Saved locally' : 'Local only'}
          </p>
          <button
            type="button"
            onClick={onOpenSettings}
            className="flex h-8 w-full items-center gap-2 rounded-control px-2 text-xs text-muted transition-colors hover:bg-hover/60 hover:text-ink"
          >
            <Icon name="settings" className="size-3.5 text-faint" />
            Settings
          </button>
        </div>
      </div>
    </aside>
  )
}
