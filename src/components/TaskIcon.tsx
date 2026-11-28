import { findTaskIcon } from './taskIcons'

interface TaskLogoProps {
  id: string | null | undefined
  className?: string
}

export function TaskLogo({ id, className = 'size-4' }: TaskLogoProps) {
  const preset = findTaskIcon(id)
  if (!preset) return null
  const Glyph = preset.icon
  return <Glyph className={className} strokeWidth={1.75} aria-hidden="true" />
}
