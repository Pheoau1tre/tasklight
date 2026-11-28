import { useEffect } from 'react'
import type { Notice } from '../hooks/useTasks'
import { Icon } from './Icon'

interface ToasterProps {
  notice: Notice | null
  onDismiss: () => void
}

export function Toaster({ notice, onDismiss }: ToasterProps) {
  useEffect(() => {
    if (!notice) return
    const timer = window.setTimeout(onDismiss, notice.action ? 8000 : 4500)
    return () => window.clearTimeout(timer)
  }, [notice, onDismiss])

  return (
    <div
      aria-live="polite"
      aria-atomic="true"
      className="pointer-events-none fixed inset-x-0 bottom-4 z-50 flex justify-center px-4"
    >
      {notice && (
        <div
          key={notice.id}
          className="pointer-events-auto flex max-w-md items-center gap-3 rounded-control border border-line-strong bg-raised px-3.5 py-2.5 text-sm shadow-pop [animation:pop_180ms_ease-out]"
        >
          <span className="text-muted">{notice.message}</span>
          {notice.action && (
            <button
              type="button"
              onClick={() => {
                notice.action?.run()
                onDismiss()
              }}
              className="shrink-0 rounded-md px-1.5 py-0.5 font-medium text-accent transition-colors hover:bg-accent/10 hover:text-accent-strong"
            >
              {notice.action.label}
            </button>
          )}
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Dismiss notification"
            className="grid size-6 shrink-0 place-items-center rounded-md text-faint transition-colors hover:bg-hover hover:text-ink"
          >
            <Icon name="x" className="size-3.5" />
          </button>
        </div>
      )}
    </div>
  )
}
