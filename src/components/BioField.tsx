import { useId } from 'react'

interface BioFieldProps {
  value: string
  onChange: (value: string) => void
  label?: string
  rows?: number
}

export function BioField({ value, onChange, label = 'Bio', rows = 3 }: BioFieldProps) {
  const fieldId = useId()

  return (
    <div>
      <label
        htmlFor={fieldId}
        className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-faint"
      >
        {label}
      </label>
      <textarea
        id={fieldId}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        rows={rows}
        maxLength={4000}
        placeholder="What is this task about?"
        className="w-full resize-y rounded-control border border-line bg-canvas px-2.5 py-2 text-sm leading-relaxed text-ink outline-none transition-colors placeholder:text-faint focus:border-accent/60"
      />
    </div>
  )
}
