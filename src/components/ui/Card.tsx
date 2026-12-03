import type { HTMLAttributes, ReactNode } from 'react'

const PAD = { default: 'p-4 sm:p-6', small: 'p-3', none: '' } as const

/** Padding is a prop, not an extra class, so it never competes with the default. */
export function Card({ className = '', pad = 'default', children, ...rest }: HTMLAttributes<HTMLElement> & { pad?: keyof typeof PAD }) {
  return (
    <section className={`rounded-card bg-surface shadow-card ${PAD[pad]} ${className}`} {...rest}>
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

export function PageHeader({ title, subtitle, action, back }: { title: ReactNode; subtitle?: ReactNode; action?: ReactNode; back?: ReactNode }) {
  return (
    <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        {back}
        <h1 className="text-2xl">{title}</h1>
        {subtitle && <p className="mt-1 text-ink-700">{subtitle}</p>}
      </div>
      {action && <div className="flex flex-wrap gap-2">{action}</div>}
    </header>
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
