import {
  Award, BookOpenCheck, CalendarDays, ClipboardCheck, HandCoins, LayoutDashboard, Settings, User, Users, Wallet, type LucideIcon,
} from 'lucide-react'
import { can, HOME, type Permission } from '../../auth/roles'
import type { Role } from '../../data/types'

export interface NavItem {
  to: string
  label: string
  /** shorter label for the phone's bottom bar */
  short: string
  icon: LucideIcon
  permission: Permission
}

/** Ordered by the director's module priorities: registration, money, grades, then the rest. */
const ITEMS: NavItem[] = [
  { to: '/dashboard', label: 'لوحة المدير', short: 'اللوحة', icon: LayoutDashboard, permission: 'dashboard.view' },
  { to: '/students', label: 'الطلاب', short: 'الطلاب', icon: Users, permission: 'students.view' },
  { to: '/payments', label: 'استلام الدفعات', short: 'الدفعات', icon: HandCoins, permission: 'payments.view' },
  { to: '/cashbox', label: 'الصندوق', short: 'الصندوق', icon: Wallet, permission: 'cashbox.view' },
  { to: '/grades', label: 'الدرجات', short: 'الدرجات', icon: BookOpenCheck, permission: 'grades.enter' },
  { to: '/certificates', label: 'الشهادات', short: 'الشهادات', icon: Award, permission: 'certificates.print' },
  { to: '/schedule', label: 'المجموعات والجدول', short: 'الجدول', icon: CalendarDays, permission: 'schedule.view' },
  { to: '/attendance', label: 'الحضور', short: 'الحضور', icon: ClipboardCheck, permission: 'attendance.record' },
  { to: '/settings', label: 'الإعدادات', short: 'الإعدادات', icon: Settings, permission: 'settings.manage' },
  { to: '/me', label: 'صفحتي', short: 'صفحتي', icon: User, permission: 'portal.view' },
]

/** Each role's home page comes first. */
export function navFor(role: Role): NavItem[] {
  const items = ITEMS.filter((i) => can(role, i.permission))
  const home = items.find((i) => i.to === HOME[role])
  return home ? [home, ...items.filter((i) => i !== home)] : items
}
