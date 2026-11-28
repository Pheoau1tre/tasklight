import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent, type MouseEvent } from 'react'
import { cx } from '../lib/cx'
import { Icon } from './Icon'

export interface PaletteCommand {
  id: string
  label: string
  hint?: string
  keywords?: string
  run: () => void
}

interface CommandPaletteProps {
  open: boolean
  commands: PaletteCommand[]
  onClose: () => void
}

export function CommandPalette({ open, commands, onClose }: CommandPaletteProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const listId = useId()
  const [query, setQuery] = useState('')
  const [active, setActive] = useState(0)

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase()
    if (!needle) return commands
    return commands.filter((command) =>
      `${command.label} ${command.keywords ?? ''}`.toLowerCase().includes(needle),
    )
  }, [commands, query])

  const activeIndex = filtered.length === 0 ? 0 : Math.min(active, filtered.length - 1)

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    if (open && !dialog.open) {
      dialog.showModal()
    } else if (!open && dialog.open) {
      dialog.close()
    }
  }, [open])

  function handleClose() {
    setQuery('')
    setActive(0)
    onClose()
  }

  function run(command: PaletteCommand) {
    dialogRef.current?.close()
    window.setTimeout(command.run, 0)
  }

  function handleBackdropClick(event: MouseEvent<HTMLDialogElement>) {
    if (event.target === event.currentTarget) dialogRef.current?.close()
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      setActive((index) => (filtered.length ? (index + 1) % filtered.length : 0))
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      setActive((index) =>
        filtered.length ? (index - 1 + filtered.length) % filtered.length : 0,
      )
    } else if (event.key === 'Enter') {
      event.preventDefault()
      const command = filtered[activeIndex]
      if (command) run(command)
    }
  }

  const activeId = filtered[activeIndex] ? `${listId}-${filtered[activeIndex].id}` : undefined

  return (
    <dialog
      ref={dialogRef}
      onClose={handleClose}
      onCancel={(event) => {
        event.preventDefault()
        dialogRef.current?.close()
      }}
      onClick={handleBackdropClick}
      aria-label="Command palette"
      className="m-auto w-[min(94vw,36rem)] overflow-hidden rounded-2xl border border-line bg-surface p-0 text-ink shadow-pop backdrop:bg-[#040507]/75 backdrop:backdrop-blur-[3px]"
    >
      <div className="border-b border-line p-3">
        <div className="flex h-11 items-center gap-2.5 rounded-control bg-canvas px-3">
          <Icon name="search" className="size-4 shrink-0 text-faint" />
          <input
            role="combobox"
            aria-expanded="true"
            aria-controls={listId}
            aria-activedescendant={activeId}
            aria-autocomplete="list"
            aria-label="Search commands"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Type a command…"
            autoFocus
            autoComplete="off"
            className="h-full w-full min-w-0 bg-transparent text-sm text-ink outline-none placeholder:text-faint"
          />
          <kbd className="hidden shrink-0 rounded border border-line bg-raised px-1.5 py-0.5 text-[10px] text-faint sm:block">
            Esc
          </kbd>
        </div>
      </div>

      <div
        id={listId}
        role="listbox"
        aria-label="Commands"
        className="max-h-80 overflow-y-auto p-2"
      >
        {filtered.map((command, index) => (
          <div
            key={command.id}
            id={`${listId}-${command.id}`}
            role="option"
            aria-selected={index === activeIndex}
            onClick={() => run(command)}
            onMouseEnter={() => setActive(index)}
            className={cx(
              'flex cursor-pointer items-center gap-2 rounded-control px-3 py-2 text-sm transition-colors',
              index === activeIndex ? 'bg-hover text-ink' : 'text-muted',
            )}
          >
            <Icon name="command" className="size-3.5 shrink-0 text-faint" />
            <span className="min-w-0 flex-1 truncate">{command.label}</span>
            {command.hint && (
              <kbd className="shrink-0 rounded border border-line bg-canvas px-1.5 py-0.5 text-[10px] text-faint">
                {command.hint}
              </kbd>
            )}
          </div>
        ))}

        {filtered.length === 0 && (
          <p className="px-3 py-8 text-center text-sm text-muted">
            No commands match “{query.trim()}”.
          </p>
        )}
      </div>

      <div className="flex items-center justify-between border-t border-line px-4 py-2 text-[11px] text-faint">
        <span>↑↓ navigate · Enter run</span>
        <span className="hidden sm:inline">Esc close</span>
      </div>
    </dialog>
  )
}
