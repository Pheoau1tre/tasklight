import { useId, useRef, type ReactNode } from 'react'
import { cx } from '../lib/cx'

const BULLET = /^\s*[-•]\s+(.*)$/

interface BioPreviewProps {
  text: string
  className?: string
}

export function BioPreview({ text, className }: BioPreviewProps) {
  const blocks: ReactNode[] = []
  let bullets: string[] = []
  let key = 0

  function flush() {
    if (bullets.length === 0) return
    blocks.push(
      <ul key={`ul-${key}`} className="list-disc space-y-0.5 pl-4">
        {bullets.map((item, index) => (
          <li key={index} className="break-words">
            {item}
          </li>
        ))}
      </ul>,
    )
    key += 1
    bullets = []
  }

  for (const line of text.split('\n')) {
    const trimmed = line.trim()
    if (!trimmed) {
      flush()
      continue
    }
    const bullet = trimmed.match(BULLET)
    if (bullet) {
      bullets.push(bullet[1] ?? '')
    } else {
      flush()
      blocks.push(
        <p key={`p-${key}`} className="break-words">
          {trimmed}
        </p>,
      )
      key += 1
    }
  }
  flush()

  return <div className={cx('space-y-1', className)}>{blocks}</div>
}

interface BioFieldProps {
  value: string
  onChange: (value: string) => void
  label?: string
  rows?: number
}

export function BioField({ value, onChange, label = 'Bio', rows = 3 }: BioFieldProps) {
  const fieldId = useId()
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  function toggleBullets() {
    const element = textareaRef.current
    if (!element) return

    const start = element.selectionStart
    const end = element.selectionEnd
    const lineStart = value.lastIndexOf('\n', start - 1) + 1
    let lineEnd = value.indexOf('\n', end)
    if (lineEnd === -1) lineEnd = value.length

    const block = value.slice(lineStart, lineEnd)
    const lines = block.split('\n')
    const filled = lines.filter((line) => line.trim() !== '')
    const allBulleted =
      filled.length > 0 && filled.every((line) => BULLET.test(line))

    const nextBlock = lines
      .map((line) => {
        if (!line.trim()) return line
        if (allBulleted) return line.replace(/^(\s*)[-•]\s+/, '$1')
        return line.replace(/^(\s*)/, '$1- ')
      })
      .join('\n')

    onChange(value.slice(0, lineStart) + nextBlock + value.slice(lineEnd))
    window.requestAnimationFrame(() => {
      element.focus()
      const caret = lineStart + nextBlock.length
      element.setSelectionRange(caret, caret)
    })
  }

  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between gap-2">
        <label
          htmlFor={fieldId}
          className="text-xs font-medium uppercase tracking-wider text-faint"
        >
          {label}
        </label>
        <button
          type="button"
          onClick={toggleBullets}
          title="Toggle bullets on the selected lines"
          className="flex h-7 items-center gap-1.5 rounded-md border border-line bg-canvas px-2 text-[11px] text-muted transition-colors hover:border-line-strong hover:text-ink"
        >
          <span aria-hidden="true">•</span>
          Bullet
        </button>
      </div>

      <textarea
        ref={textareaRef}
        id={fieldId}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        rows={rows}
        maxLength={4000}
        placeholder="What is this task about?"
        className="w-full resize-y rounded-control border border-line bg-canvas px-2.5 py-2 text-sm leading-relaxed text-ink outline-none transition-colors placeholder:text-faint focus:border-accent/60"
      />

      {value.trim() && (
        <div className="mt-2 rounded-control border border-line bg-canvas/40 px-2.5 py-2">
          <p className="mb-1 text-[9px] font-medium uppercase tracking-wider text-faint">
            Preview
          </p>
          <BioPreview text={value} className="text-[13px] text-muted" />
        </div>
      )}
    </div>
  )
}
