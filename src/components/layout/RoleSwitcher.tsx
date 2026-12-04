import { useId } from 'react'
import { ChevronDown, Eye } from 'lucide-react'
import { ROLES } from '../../auth/roles'
import type { Role } from '../../data/types'

/** Sits on the dark header: white text, lime outline. */
export function RoleSwitcher({ role, onChange }: { role: Role; onChange: (r: Role) => void }) {
  const id = useId()
  return (
    <div className="flex items-center gap-2">
      <label htmlFor={id} className="hidden items-center gap-1 text-sm text-on-dark-muted sm:flex">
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
          className="min-h-11 appearance-none rounded-full border border-lime-400/70 bg-night-800 py-1 ps-4 pe-10 font-semibold text-white"
        >
          {ROLES.map((r) => (
            <option key={r.id} value={r.id} className="bg-night-800 text-white">
              {r.label}
            </option>
          ))}
        </select>
        <ChevronDown size={18} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-lime-400" aria-hidden />
      </div>
    </div>
  )
}
