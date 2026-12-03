import { useId } from 'react'
import { ChevronDown, Eye } from 'lucide-react'
import { ROLES } from '../../auth/roles'
import type { Role } from '../../data/types'

export function RoleSwitcher({ role, onChange }: { role: Role; onChange: (r: Role) => void }) {
  const id = useId()
  return (
    <div className="flex items-center gap-2">
      <label htmlFor={id} className="hidden items-center gap-1 text-sm text-ink-700 sm:flex">
        <Eye size={16} aria-hidden />
        عرض المنظومة بعين
      </label>
      <label htmlFor={id} className="sr-only sm:hidden">
        عرض المنظومة بعين
      </label>
      <div className="relative">
        <select
          id={id}
          value={role}
          onChange={(e) => onChange(e.target.value as Role)}
          className="min-h-11 appearance-none rounded-control border border-primary-600 bg-primary-50 py-1 ps-3 pe-9 font-semibold text-primary-800"
        >
          {ROLES.map((r) => (
            <option key={r.id} value={r.id}>
              {r.label}
            </option>
          ))}
        </select>
        <ChevronDown size={18} className="pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2 text-primary-800" aria-hidden />
      </div>
    </div>
  )
}
