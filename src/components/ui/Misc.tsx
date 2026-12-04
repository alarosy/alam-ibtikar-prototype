import type { ReactNode } from 'react'
import { Check } from 'lucide-react'
import { formatMoney } from '../../data/logic/money'
import type { Dirhams } from '../../data/types'

/** Money is isolated left-to-right so «-25» never renders as «25-» inside Arabic text. */
export function Money({ value, className = '' }: { value: Dirhams; className?: string }) {
  return (
    <span className={`num whitespace-nowrap ${className}`}>
      <bdi dir="ltr">{formatMoney(value, { currency: false })}</bdi> د.ل
    </span>
  )
}

export function Ltr({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <bdi dir="ltr" className={`num whitespace-nowrap ${className}`}>
      {children}
    </bdi>
  )
}

export function Tabs<T extends string>({
  tabs,
  value,
  onChange,
  label,
}: {
  tabs: { value: T; label: ReactNode }[]
  value: T
  onChange: (v: T) => void
  label: string
}) {
  return (
    <div role="tablist" aria-label={label} className="relative -mx-4 mb-5 flex gap-1.5 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0">
      {tabs.map((t) => (
        <button
          key={t.value}
          role="tab"
          type="button"
          aria-selected={value === t.value}
          onClick={() => onChange(t.value)}
          className={`min-h-11 shrink-0 rounded-full border px-4 font-semibold whitespace-nowrap transition-colors ${
            value === t.value ? 'border-night-950 bg-night-950 text-white' : 'border-soft bg-surface text-ink-700 hover:border-field hover:text-ink-900'
          }`}
        >
          {t.label}
        </button>
      ))}
    </div>
  )
}

export function Stepper({ steps, current }: { steps: string[]; current: number }) {
  return (
    <ol className="mb-6 flex items-center gap-2" aria-label="خطوات التسجيل">
      {steps.map((label, i) => {
        const done = i < current
        const active = i === current
        return (
          <li key={label} className="flex min-w-0 flex-1 items-center gap-2" aria-current={active ? 'step' : undefined}>
            <span
              className={`grid size-9 shrink-0 place-items-center rounded-full text-sm font-bold ${
                done ? 'bg-lime-400 text-night-950' : active ? 'bg-night-950 text-white ring-4 ring-lime-400/50' : 'bg-soft text-ink-700'
              }`}
            >
              {done ? <Check size={18} aria-hidden /> : i + 1}
            </span>
            <span className={`hidden truncate text-sm md:block ${active ? 'font-semibold text-ink-900' : 'text-ink-700'}`}>{label}</span>
            {i < steps.length - 1 && <span className="h-0.5 min-w-3 flex-1 bg-soft" aria-hidden />}
          </li>
        )
      })}
    </ol>
  )
}

export function Kpi({
  label,
  value,
  sub,
  icon,
  tone = 'primary',
  dark = false,
  children,
}: {
  label: string
  value: ReactNode
  sub?: ReactNode
  icon: ReactNode
  tone?: 'primary' | 'danger' | 'warning' | 'success'
  /** dark card with a lime icon square, like the reference's services grid */
  dark?: boolean
  children?: ReactNode
}) {
  const tones = {
    primary: 'bg-lime-50 text-leaf-700',
    danger: 'bg-danger-50 text-danger-700',
    warning: 'bg-warning-50 text-warning-700',
    success: 'bg-success-50 text-success-700',
  }
  if (dark) {
    return (
      <div className="dark-surface flex h-full flex-col rounded-card border border-white/10 bg-night-800/80 p-4 text-white backdrop-blur sm:p-5">
        <span className={`mb-3 grid size-10 place-items-center rounded-control ${tone === 'danger' ? 'bg-danger-700 text-white' : 'bg-lime-400 text-night-950'}`} aria-hidden>
          {icon}
        </span>
        <p className="font-medium text-on-dark-muted">{label}</p>
        <p className="num mt-1 font-display text-3xl font-extrabold text-white">{value}</p>
        {sub && <p className="mt-1 text-sm text-on-dark-muted">{sub}</p>}
        {children && <div className="mt-3 flex-1">{children}</div>}
      </div>
    )
  }
  return (
    <div className="flex h-full flex-col rounded-card border border-soft bg-surface p-4 shadow-card sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <p className="font-medium text-ink-700">{label}</p>
        <span className={`grid size-10 shrink-0 place-items-center rounded-control ${tones[tone]}`} aria-hidden>
          {icon}
        </span>
      </div>
      <p className="num mt-1 font-display text-3xl font-extrabold text-ink-900">{value}</p>
      {sub && <p className="mt-1 text-sm text-ink-700">{sub}</p>}
      {children && <div className="mt-3 flex-1">{children}</div>}
    </div>
  )
}

export function Meter({ value, max, tone = 'primary', label }: { value: number; max: number; tone?: 'primary' | 'danger' | 'warning'; label: string }) {
  const pct = Math.max(0, Math.min(100, max ? (value / max) * 100 : 0))
  const color = tone === 'danger' ? 'bg-danger-700' : tone === 'warning' ? 'bg-warning-700' : 'bg-leaf-700'
  return (
    <div role="meter" aria-label={label} aria-valuemin={0} aria-valuemax={max} aria-valuenow={value} className="h-2.5 w-full overflow-hidden rounded-full bg-soft">
      <div className={`h-full rounded-full ${color}`} style={{ width: `${pct}%` }} />
    </div>
  )
}

export function DataList({ items }: { items: { label: ReactNode; value: ReactNode }[] }) {
  return (
    <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
      {items.map((it, i) => (
        <div key={i} className="min-w-0">
          <dt className="text-sm text-ink-500">{it.label}</dt>
          <dd className="font-medium break-words">{it.value}</dd>
        </div>
      ))}
    </dl>
  )
}
