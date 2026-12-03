import type { Role } from '../data/types'

export const ROLES: { id: Role; label: string }[] = [
  { id: 'director', label: 'المدير' },
  { id: 'reception', label: 'الاستقبال' },
  { id: 'accountant', label: 'المحاسب' },
  { id: 'teacher', label: 'المعلم' },
  { id: 'student', label: 'الطالب' },
]

export const roleLabel = (r: Role) => ROLES.find((x) => x.id === r)?.label ?? r

/** Permissions are checked, never role names (CLAUDE.md §4). `payments.receive` is granted per user in Settings. */
export type Permission =
  | 'dashboard.view'
  | 'students.view'
  | 'students.create'
  | 'payments.view'
  | 'receipts.view'
  | 'cashbox.view'
  | 'receipts.requestCancel'
  | 'receipts.approveCancel'
  | 'schedule.view'
  | 'schedule.edit'
  | 'attendance.record'
  | 'attendance.editPast'
  | 'grades.enter'
  | 'grades.approve'
  | 'certificates.print'
  | 'settings.manage'
  | 'portal.view'

const MATRIX: Record<Permission, Role[]> = {
  'dashboard.view': ['director'],
  'students.view': ['director', 'reception', 'accountant'],
  'students.create': ['director', 'reception', 'accountant'],
  'payments.view': ['director', 'reception', 'accountant'],
  'receipts.view': ['director', 'accountant', 'reception'],
  'cashbox.view': ['director', 'accountant'],
  'receipts.requestCancel': ['accountant'],
  'receipts.approveCancel': ['director'],
  'schedule.view': ['director', 'reception', 'teacher'],
  'schedule.edit': ['director', 'reception'],
  'attendance.record': ['director', 'teacher'],
  'attendance.editPast': ['director'],
  'grades.enter': ['director', 'teacher'],
  'grades.approve': ['director'],
  'certificates.print': ['director'],
  'settings.manage': ['director'],
  'portal.view': ['student'],
}

export const can = (role: Role, permission: Permission) => MATRIX[permission].includes(role)

export const HOME: Record<Role, string> = {
  director: '/dashboard',
  reception: '/students',
  accountant: '/cashbox',
  teacher: '/attendance',
  student: '/me',
}

/** Which permission opens each top-level path — used when switching roles. */
export const PATH_PERMISSION: Record<string, Permission> = {
  dashboard: 'dashboard.view',
  students: 'students.view',
  payments: 'payments.view',
  receipts: 'receipts.view',
  cashbox: 'cashbox.view',
  schedule: 'schedule.view',
  attendance: 'attendance.record',
  grades: 'grades.enter',
  certificates: 'certificates.print',
  settings: 'settings.manage',
  me: 'portal.view',
}
