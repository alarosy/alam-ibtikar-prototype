import { useState, type ReactNode } from 'react'
import { MoreHorizontal, X } from 'lucide-react'
import { NavLink } from 'react-router'
import type { Role } from '../../data/types'
import { roleLabel } from '../../auth/roles'
import { DemoBanner } from './DemoBanner'
import { Logo } from './Logo'
import { navFor } from './nav'
import { RoleSwitcher } from './RoleSwitcher'

export interface ShellProps {
  role: Role
  onRoleChange: (r: Role) => void
  userName: string
  userTitle: string
  dateText: string
  children: ReactNode
}

export function AppShell({ role, onRoleChange, userName, userTitle, dateText, children }: ShellProps) {
  const items = navFor(role)
  const [moreOpen, setMoreOpen] = useState(false)
  const barItems = items.length > 5 ? items.slice(0, 4) : items
  const moreItems = items.length > 5 ? items.slice(4) : []

  return (
    <div className="glow-page min-h-dvh">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:right-2 focus:z-50 focus:rounded-control focus:bg-surface focus:p-3">
        تخطَّ إلى المحتوى
      </a>
      <DemoBanner dateText={dateText} />

      <header className="dark-surface no-print sticky top-[34px] z-30 border-b border-night-700 bg-night-950 text-white">
        <div className="flex min-h-16 items-center justify-between gap-3 px-4 lg:px-6">
          <Logo compact onDark />
          <div className="flex items-center gap-4">
            <div className="hidden text-left leading-tight md:block">
              <p className="font-semibold text-white">{userName}</p>
              <p className="text-sm text-on-dark-muted">{userTitle}</p>
            </div>
            <RoleSwitcher role={role} onChange={onRoleChange} />
          </div>
        </div>
      </header>

      <div className="lg:flex">
        <nav aria-label="القائمة الرئيسية" className="dark-surface glow-side no-print sticky top-[99px] hidden h-[calc(100dvh-99px)] w-64 shrink-0 overflow-y-auto p-3 pt-5 lg:block">
          <ul className="space-y-1">
            {items.map(({ to, label, icon: Icon }) => (
              <li key={to}>
                <NavLink
                  to={to}
                  className={({ isActive }) =>
                    `flex min-h-12 items-center gap-3 rounded-full px-4 font-medium transition-colors ${
                      isActive ? 'bg-lime-400 font-semibold text-night-950' : 'text-on-dark-muted hover:bg-white/5 hover:text-white'
                    }`
                  }
                >
                  <Icon size={20} aria-hidden />
                  {label}
                </NavLink>
              </li>
            ))}
          </ul>
          <p className="mt-6 px-4 text-sm text-on-dark-muted">تعرض القائمة ما يخص دور «{roleLabel(role)}» فقط.</p>
        </nav>

        <main id="main" className="min-w-0 flex-1 px-4 pt-5 pb-28 sm:px-6 lg:px-8 lg:pt-8 lg:pb-12">
          <div className="mx-auto max-w-6xl">{children}</div>
        </main>
      </div>

      {/* Phone: bottom bar */}
      <nav aria-label="القائمة السفلية" className="dark-surface no-print fixed inset-x-0 bottom-0 z-30 border-t border-night-700 bg-night-950 pb-[env(safe-area-inset-bottom)] lg:hidden">
        <ul className="grid" style={{ gridTemplateColumns: `repeat(${barItems.length + (moreItems.length ? 1 : 0)}, minmax(0, 1fr))` }}>
          {barItems.map(({ to, short, icon: Icon }) => (
            <li key={to}>
              <NavLink
                to={to}
                className={({ isActive }) =>
                  `flex min-h-16 flex-col items-center justify-center gap-1 text-sm font-medium ${isActive ? 'text-lime-400' : 'text-on-dark-muted'}`
                }
              >
                {({ isActive }) => (
                  <>
                    <span className={`grid h-7 w-12 place-items-center rounded-full ${isActive ? 'bg-lime-400 text-night-950' : ''}`}>
                      <Icon size={20} aria-hidden />
                    </span>
                    {short}
                  </>
                )}
              </NavLink>
            </li>
          ))}
          {moreItems.length > 0 && (
            <li>
              <button
                type="button"
                onClick={() => setMoreOpen(true)}
                aria-expanded={moreOpen}
                className="flex min-h-16 w-full flex-col items-center justify-center gap-1 text-sm font-medium text-on-dark-muted"
              >
                <span className="grid h-7 w-12 place-items-center"><MoreHorizontal size={20} aria-hidden /></span>
                المزيد
              </button>
            </li>
          )}
        </ul>
      </nav>

      {moreOpen && (
        <div className="no-print fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="بقية الصفحات">
          <button type="button" className="absolute inset-0 bg-night-950/60" aria-label="إغلاق" onClick={() => setMoreOpen(false)} />
          <div className="dark-surface glow-side absolute inset-x-0 bottom-0 rounded-t-card p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] text-white shadow-dialog">
            <div className="mb-2 flex items-center justify-between">
              <p className="font-display text-lg font-bold text-white">بقية الصفحات</p>
              <button type="button" onClick={() => setMoreOpen(false)} className="grid size-11 place-items-center rounded-full hover:bg-white/10" aria-label="إغلاق">
                <X size={22} aria-hidden />
              </button>
            </div>
            <ul className="space-y-1">
              {moreItems.map(({ to, label, icon: Icon }) => (
                <li key={to}>
                  <NavLink
                    to={to}
                    onClick={() => setMoreOpen(false)}
                    className={({ isActive }) => `flex min-h-12 items-center gap-3 rounded-full px-4 font-medium ${isActive ? 'bg-lime-400 text-night-950' : 'text-on-dark-muted hover:bg-white/5 hover:text-white'}`}
                  >
                    <Icon size={20} aria-hidden />
                    {label}
                  </NavLink>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </div>
  )
}
