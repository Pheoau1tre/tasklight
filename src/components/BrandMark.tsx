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
      <defs>
        <linearGradient id="brand-tile" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#8bbcff" />
          <stop offset="1" stopColor="#4f8df7" />
        </linearGradient>
        <clipPath id="brand-clip">
          <rect width="64" height="64" rx="16" />
        </clipPath>
      </defs>
      <rect width="64" height="64" rx="16" fill="url(#brand-tile)" />
      <g clipPath="url(#brand-clip)">
        <path
          d="M-10 52L52 -10"
          stroke="#ffffff"
          strokeOpacity="0.16"
          strokeWidth="12"
        />
        <path
          d="M-4 64L64 -4"
          stroke="#ffffff"
          strokeOpacity="0.08"
          strokeWidth="5"
        />
      </g>
      <path
        d="M16 33.5l9.5 9.5L48 20.5"
        stroke="#f8fbff"
        strokeWidth="6.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}
