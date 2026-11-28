interface BrandMarkProps {
  className?: string
}

export function BrandMark({ className = 'size-8' }: BrandMarkProps) {
  return (
    <svg
      viewBox="0 0 64 64"
      className={className}
      aria-hidden="true"
      focusable="false"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <rect width="64" height="64" rx="16" fill="#11141b" />
      <rect
        x="1"
        y="1"
        width="62"
        height="62"
        rx="15"
        stroke="#2b303c"
        strokeWidth="1.5"
      />
      <path
        d="M18 20h28M32 20v26"
        stroke="#ececef"
        strokeWidth="4.5"
        strokeLinecap="round"
      />
      <circle cx="45" cy="44" r="5.5" fill="#6ea8fe" />
    </svg>
  )
}
