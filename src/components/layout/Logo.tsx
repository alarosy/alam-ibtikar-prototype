/** Placeholder mark until the institute's real logo file is provided (D-010). */
export function LogoMark({ size = 40 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden className="shrink-0">
      <rect width="64" height="64" rx="14" fill="#0B6B7A" />
      <circle cx="32" cy="32" r="17" fill="none" stroke="#fff" strokeWidth="4" />
      <path d="M32 17 L35.5 28.5 L47 32 L35.5 35.5 L32 47 L28.5 35.5 L17 32 L28.5 28.5 Z" fill="#E9B04F" />
    </svg>
  )
}

export function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <span className="flex items-center gap-3">
      <LogoMark size={compact ? 36 : 44} />
      <span className="leading-tight">
        <span className="block font-bold text-ink-900">معهد عالم الابتكار</span>
        {!compact && <span className="block text-sm text-ink-500">منظومة الإدارة</span>}
      </span>
    </span>
  )
}
