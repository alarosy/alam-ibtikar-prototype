/**
 * Domain model of the prototype. Field names mirror what the Laravel models will expose in Phase 1.
 * Money is always integer dirhams; dates are ISO 'YYYY-MM-DD'.
 */
import type { PaymentMethod, ReceiptStatus } from './logic/cashbox'
import type { ISODate } from './logic/dates'
import type { Bands, Scores } from './logic/grades'
import type { Dirhams } from './logic/money'
import type { AppliedDiscount, Installment } from './logic/pricing'
import type { DayPattern, Slot } from './logic/schedule'
import type { Versioned } from './logic/settings'

export type { Dirhams, ISODate, Installment, AppliedDiscount, PaymentMethod, ReceiptStatus, DayPattern, Slot, Versioned, Bands, Scores }

export type Role = 'director' | 'reception' | 'accountant' | 'teacher' | 'student'
export type Department = 'إداري' | 'مالي' | 'تقني' | 'طبي'

export interface Branch {
  id: string
  code: number
  name: string
}

export interface Room {
  id: string
  branchId: string
  name: string
  capacity: number
  equipment: string
}

export interface Program {
  id: string
  name: string
  /** two letters used in group codes, e.g. «حس» */
  short: string
  department: Department
}

/** A 4-week period in which one level runs. */
export interface Cycle {
  id: string
  start: ISODate
  end: ISODate
}

export type GroupStatus = 'finished' | 'running' | 'postponed' | 'open'

export interface Group {
  id: string
  code: string
  programId: string
  level: number
  cycleId: string
  branchId: string
  teacherId: string
  roomId: string | null
  pattern: DayPattern | null
  slot: Slot | null
  capacity: number
  status: GroupStatus
}

export interface Staff {
  id: string
  name: string
  title: string
  role: Role
  phone: string
  specialty?: string
  branchId: string
}

export type StudentStatus = 'pending' | 'active' | 'frozen' | 'withdrawn' | 'transferred' | 'completed' | 'dismissed'
export type Gender = 'm' | 'f'

export interface Student {
  /** رقم القيد: السنة-الفرع-التسلسل */
  id: string
  name: string
  gender: Gender
  birthDate: ISODate
  nationalId: string
  phone: string
  guardianPhone: string | null
  qualification: string
  branchId: string
  status: StudentStatus
  registeredAt: ISODate
  siblingOf: string | null
  note: string | null
}

export interface Sponsor {
  id: string
  name: string
}

export type Payer = { kind: 'student' } | { kind: 'sponsor'; sponsorId: string }

export type EnrollmentStatus = 'pending' | 'active' | 'completed' | 'withdrawn' | 'frozen'

/** One student in one level. The price is a snapshot taken at enrollment and never changes. */
export interface Enrollment {
  id: string
  studentId: string
  groupId: string
  programId: string
  level: number
  createdAt: ISODate
  createdBy: string
  status: EnrollmentStatus
  payer: Payer
  levelFee: Dirhams
  discount: AppliedDiscount | null
  registrationFee: Dirhams
  total: Dirhams
  installments: Installment[]
}

export interface Receipt {
  no: string
  date: ISODate
  time: string
  enrollmentId: string
  studentId: string
  /** signed: reversal entries are negative */
  amount: Dirhams
  method: PaymentMethod
  transferRef: string | null
  receivedBy: string
  kind: 'payment' | 'reversal'
  reversalOf: string | null
  status: ReceiptStatus
  cancelRequest: { by: string; reason: string; at: ISODate } | null
  cancelledBy: string | null
  reversedBy: string | null
}

export type AttendanceMark = 'present' | 'absent' | 'late' | 'excused'

export interface Session {
  id: string
  groupId: string
  date: ISODate
  slot: Slot
  recordedAt: string | null
  recordedBy: string | null
  /** only non-present students are stored */
  marks: Record<string, Exclude<AttendanceMark, 'present'>>
  editedAfterDay: { by: string; at: ISODate } | null
}

export type SheetStatus = 'draft' | 'submitted' | 'approved'

export interface GradeRow extends Scores {
  studentId: string
  /** for finished cycles where sessions are not kept in the prototype */
  attendancePercent?: number
}

export interface GradeEdit {
  studentId: string
  field: keyof Scores
  from: number | null
  to: number | null
  reason: string
  by: string
  at: ISODate
}

export interface GradeSheet {
  id: string
  groupId: string
  status: SheetStatus
  rows: GradeRow[]
  submittedAt: ISODate | null
  approvedAt: ISODate | null
  approvedBy: string | null
  edits: GradeEdit[]
}

export interface Certificate {
  serial: string
  studentId: string
  programId: string
  level: number
  groupId: string
  total: number
  label: string
  issuedAt: ISODate
  status: 'valid' | 'revoked'
  revokeReason: string | null
}

export interface Weights {
  midterm: number
  final: number
  coursework: number
}

export interface SettingsState {
  levelFees: Record<string, Versioned<Dirhams>[]>
  registrationFee: Versioned<Dirhams>[]
  siblingPercent: Versioned<number>[]
  fullPaymentPercent: Versioned<number>[]
  discretionaryMax: number
  firstInstallmentPercent: number
  secondDueAfterDays: number
  weights: Weights
  weightsByProgram: Record<string, Weights>
  bands: Bands
  passMark: number
  sessionRate: Versioned<Dirhams>[]
  absenceAlertPercent: number
  minGroupSize: number
  /** staff ids holding the `payments.receive` permission */
  paymentReceivers: string[]
}

export interface AuditEntry {
  at: string
  by: string
  action: string
  detail: string
}

export interface Store {
  branches: Branch[]
  rooms: Room[]
  programs: Program[]
  cycles: Cycle[]
  staff: Staff[]
  sponsors: Sponsor[]
  groups: Group[]
  students: Student[]
  enrollments: Enrollment[]
  receipts: Receipt[]
  sessions: Session[]
  gradeSheets: GradeSheet[]
  certificates: Certificate[]
  settings: SettingsState
  audit: AuditEntry[]
}
