import type { HTMLAttributes, ReactNode } from 'react'

const PAD = { default: 'p-4 sm:p-6', small: 'p-3', none: '' } as const
const TONE = {
  light: 'border border-soft bg-surface text-ink-900 shadow-card',
  dark: 'dark-surface border border-night-700 bg-night-800 text-white',
} as const

/** Padding and tone are props, not extra classes, so they never compete with the defaults. */
export function Card({
  className = '',
  pad = 'default',
  tone = 'light',
  children,
  ...rest
}: HTMLAttributes<HTMLElement> & { pad?: keyof typeof PAD; tone?: keyof typeof TONE }) {
  return (
    <section className={`rounded-card ${TONE[tone]} ${PAD[pad]} ${className}`} {...rest}>
      {children}
    </section>
  )
}

export function CardHeader({ title, subtitle, action }: { title: ReactNode; subtitle?: ReactNode; action?: ReactNode }) {
  return (
    <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
      <div>
        <h2 className="text-lg">{title}</h2>
        {subtitle && <p className="text-sm text-ink-500">{subtitle}</p>}
      </div>
      {action}
    </div>
  )
}

/** Small pill above a heading, like «من نحن» in the reference. */
export function Eyebrow({ children, dark = false }: { children: ReactNode; dark?: boolean }) {
  return (
    <span
      className={`mb-2 inline-flex items-center gap-1.5 rounded-full px-3 py-0.5 text-sm font-semibold ${
        dark ? 'border border-white/15 bg-white/10 text-white' : 'border border-soft bg-surface text-ink-700'
      }`}
    >
      <span className={`size-1.5 rounded-full ${dark ? 'bg-lime-400' : 'bg-leaf-700'}`} aria-hidden />
      {children}
    </span>
  )
}

export function PageHeader({
  title, subtitle, action, back, eyebrow,
}: { title: ReactNode; subtitle?: ReactNode; action?: ReactNode; back?: ReactNode; eyebrow?: ReactNode }) {
  return (
    <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        {back}
        {eyebrow && <div><Eyebrow>{eyebrow}</Eyebrow></div>}
        <h1 className="text-2xl font-extrabold sm:text-4xl">{title}</h1>
        {subtitle && <p className="mt-2 max-w-3xl text-ink-700">{subtitle}</p>}
      </div>
      {action && <div className="flex flex-wrap gap-2">{action}</div>}
    </header>
  )
}

/** Dark glowing band at the top of key screens, like the reference's hero. */
export function Hero({
  eyebrow, title, subtitle, action, children, className = '',
}: { eyebrow?: ReactNode; title: ReactNode; subtitle?: ReactNode; action?: ReactNode; children?: ReactNode; className?: string }) {
  return (
    <section className={`dark-surface glow-dark relative mb-6 overflow-hidden rounded-card p-5 text-white sm:p-8 ${className}`}>
      <div className="flex flex-wrap items-end justify-between gap-5">
        <div className="min-w-0 max-w-3xl">
          {eyebrow && <Eyebrow dark>{eyebrow}</Eyebrow>}
          <h1 className="font-display text-[1.875rem] leading-[2.75rem] font-extrabold text-white sm:text-hero">{title}</h1>
          {subtitle && <p className="mt-3 text-lg text-white/85">{subtitle}</p>}
        </div>
        {action && <div className="flex flex-wrap gap-2">{action}</div>}
      </div>
      {children && <div className="mt-6">{children}</div>}
    </section>
  )
}

export function EmptyState({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="rounded-card border border-dashed border-field bg-surface px-6 py-10 text-center">
      <p className="text-lg font-semibold">{title}</p>
      {children && <div className="mt-2 text-ink-700">{children}</div>}
    </div>
  )
}

export function Notice({ tone = 'info', title, children, icon }: { tone?: 'info' | 'warning' | 'danger' | 'success'; title?: ReactNode; children?: ReactNode; icon?: ReactNode }) {
  const tones = {
    info: 'bg-info-50 text-info-700 border-info-700/20',
    warning: 'bg-warning-50 text-warning-700 border-warning-700/20',
    danger: 'bg-danger-50 text-danger-700 border-danger-700/20',
    success: 'bg-success-50 text-success-700 border-success-700/20',
  }
  return (
    <div role={tone === 'danger' ? 'alert' : 'status'} className={`flex gap-3 rounded-card border p-4 ${tones[tone]}`}>
      {icon && <span className="mt-0.5 shrink-0">{icon}</span>}
      <div className="min-w-0">
        {title && <p className="font-semibold">{title}</p>}
        {children && <div className="text-ink-900">{children}</div>}
      </div>
    </div>
  )
}
