import { useId } from 'react'

/** Placeholder mark until the institute's real logo file is provided (D-010): a black tile with a lime glow. */
export function LogoMark({ size = 40 }: { size?: number }) {
  const glow = `logo-glow-${useId().replace(/:/g, '')}`
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden className="shrink-0">
      <defs>
        <radialGradient id={glow} cx="0.2" cy="1" r="0.95">
          <stop offset="0" stopColor="#C8F135" />
          <stop offset="0.45" stopColor="#C8F135" stopOpacity="0.45" />
          <stop offset="1" stopColor="#0A0C09" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="64" height="64" rx="16" fill="#0A0C09" />
      <rect width="64" height="64" rx="16" fill={`url(#${glow})`} />
      <path d="M32 14 L36 28 L50 32 L36 36 L32 50 L28 36 L14 32 L28 28 Z" fill="#FFFFFF" />
    </svg>
  )
}

export function Logo({ compact = false, onDark = false }: { compact?: boolean; onDark?: boolean }) {
  return (
    <span className="flex items-center gap-3">
      <LogoMark size={compact ? 38 : 46} />
      <span className="leading-tight">
        <span className={`block font-display font-extrabold ${onDark ? 'text-white' : 'text-ink-900'}`}>عالم الابتكار</span>
        {!compact && <span className={`block text-sm ${onDark ? 'text-on-dark-muted' : 'text-ink-500'}`}>منظومة إدارة المعهد</span>}
      </span>
    </span>
  )
}
