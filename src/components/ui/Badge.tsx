import type { ReactNode } from 'react'

export type Tone = 'neutral' | 'primary' | 'success' | 'warning' | 'danger' | 'info'

const tones: Record<Tone, string> = {
  neutral: 'bg-bg text-ink-700 border-soft',
  primary: 'bg-primary-50 text-primary-800 border-primary-100',
  success: 'bg-success-50 text-success-700 border-success-700/20',
  warning: 'bg-warning-50 text-warning-700 border-warning-700/20',
  danger: 'bg-danger-50 text-danger-700 border-danger-700/20',
  info: 'bg-info-50 text-info-700 border-info-700/20',
}

/** Colour is never the only signal: every badge carries a word, and optionally an icon. */
export function Badge({ tone = 'neutral', icon, children }: { tone?: Tone; icon?: ReactNode; children: ReactNode }) {
  return (
    <span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-sm font-medium whitespace-nowrap ${tones[tone]}`}>
      {icon}
      {children}
    </span>
  )
}
