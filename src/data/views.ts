/**
 * Shapes that pages receive as props. In Phase 1 a Laravel controller returns the same shapes
 * through Inertia::render(), so pages port unchanged.
 */
import type { Balance } from './logic/balance'
import type { DailySummary } from './logic/cashbox'
import type { DiscountKind, Quote } from './logic/pricing'
import type {
  AttendanceMark, Branch, Certificate, Cycle, DayPattern, Dirhams, Enrollment, Gender, Group, ISODate, PaymentMethod,
  Program, Receipt, Role, Room, Scores, SettingsState, SheetStatus, Slot, Sponsor, Student, StudentStatus, Weights,
} from './types'

export interface CurrentUser {
  id: string
  name: string
  title: string
}

// ── Students ────────────────────────────────────────────────────────────────
export interface StudentRow {
  id: string
  name: string
  phone: string | null
  status: StudentStatus
  branchName: string
  programId: string | null
  current: string | null
  groupCode: string | null
  overdue: Dirhams
  remaining: Dirhams
}

export interface EnrollmentView {
  enrollment: Enrollment
  group: Group
  program: Program
  cycle: Cycle
  teacherName: string
  roomName: string | null
  scheduleText: string
  payerName: string
  balance: Balance
  receipts: Receipt[]
  blockedFromExam: boolean
}

export interface GradeLine {
  sheetId: string
  groupCode: string
  programName: string
  level: number
  scores: Scores
  weights: Weights
  total: number | null
  label: string | null
  sheetStatus: SheetStatus
}

export interface StudentProfile {
  student: Student
  /** null when the viewer may not see it (D-009) */
  nationalId: string | null
  phone: string | null
  guardianPhone: string | null
  age: number
  branchName: string
  sibling: { id: string; name: string } | null
  enrollments: EnrollmentView[]
  grades: GradeLine[]
  certificates: Certificate[]
  overdue: Dirhams
  remaining: Dirhams
}

// ── Registration and payments ───────────────────────────────────────────────
export interface GroupOption {
  id: string
  code: string
  programId: string
  level: number
  startDate: ISODate
  teacherName: string
  roomName: string | null
  scheduleText: string
  enrolled: number
  capacity: number
  minSize: number
  branchName: string
}

export interface RegistrationOptions {
  today: ISODate
  programs: { program: Program; fee: Dirhams }[]
  registrationFee: Dirhams
  groups: GroupOption[]
  siblingPercent: number
  fullPaymentPercent: number
  discretionaryMax: number
  firstInstallmentPercent: number
  secondDueAfterDays: number
  sponsors: Sponsor[]
  students: { id: string; name: string }[]
}

export interface RegistrationInput {
  name: string
  gender: Gender
  birthDate: ISODate
  nationalId: string
  phone: string
  guardianPhone: string | null
  qualification: string
  groupId: string
  siblingId: string | null
  payInFull: boolean
  discretionaryPercent: number | null
  payerSponsorId: string | null
}

export interface PaymentInput {
  enrollmentId: string
  amount: Dirhams
  method: PaymentMethod
  transferRef: string | null
}

export interface PaymentQueueItem {
  enrollmentId: string
  studentId: string
  studentName: string
  label: string
  kind: 'first' | 'installment'
  amount: Dirhams
  dueDate: ISODate
  overdue: boolean
}

export interface PaymentContext {
  view: EnrollmentView
  studentName: string
  studentId: string
  suggested: Dirhams
}

export interface ReceiptView {
  receipt: Receipt
  studentName: string
  studentId: string
  payerName: string
  receiverName: string
  purpose: string
  remainingAfter: Dirhams
  branchName: string
  reversal: Receipt | null
  original: Receipt | null
}

// ── Cashbox ─────────────────────────────────────────────────────────────────
export interface CashRow {
  receipt: Receipt
  studentName: string
  payerName: string
  receiverName: string
  requestedBy: string | null
}

export interface CashboxView {
  date: ISODate
  today: ISODate
  summary: DailySummary
  rows: CashRow[]
  pendingCancels: CashRow[]
  /** true once someone other than the director may receive money */
  closeRequired: boolean
  receiverNames: string[]
}

// ── Dashboard ───────────────────────────────────────────────────────────────
export interface DashboardView {
  today: ISODate
  activeStudents: number
  activeByBranch: { name: string; count: number }[]
  todaySummary: DailySummary
  monthTotal: Dirhams
  lastMonthTotal: Dirhams
  overdueTotal: Dirhams
  overdueStudents: number
  groups: { id: string; code: string; programName: string; enrolled: number; capacity: number; status: Group['status'] }[]
  absencePercent: number
  absenceAlerts: number
  worstGroups: { code: string; percent: number }[]
  newThisMonth: number
  pendingPayments: number
  sessionsToday: { total: number; recorded: number; inProgress: number; later: number }
}

// ── Schedule ────────────────────────────────────────────────────────────────
export interface ScheduleBlockView {
  group: Group
  programName: string
  teacherName: string
  enrolled: number
}

export interface ScheduleView {
  cycles: { id: string; label: string }[]
  cycleId: string
  branches: Branch[]
  rooms: Room[]
  teachers: { id: string; name: string; specialty: string }[]
  blocks: ScheduleBlockView[]
  unscheduled: ScheduleBlockView[]
  groups: (ScheduleBlockView & { roomName: string | null; scheduleText: string; minSize: number })[]
}

export interface BlockInput {
  groupId: string
  pattern: DayPattern
  slot: Slot
  roomId: string
  teacherId: string
}

// ── Attendance ──────────────────────────────────────────────────────────────
export interface SessionOption {
  id: string
  label: string
  date: ISODate
  groupCode: string
  timeText: string
  recorded: boolean
  isNow: boolean
}

export interface AttendanceSheet {
  sessionId: string
  date: ISODate
  isToday: boolean
  isNow: boolean
  groupCode: string
  programName: string
  level: number
  roomName: string
  timeText: string
  recordedAt: string | null
  students: { id: string; name: string; mark: AttendanceMark; absencePercent: number; alert: boolean }[]
}

export interface AttendanceView {
  today: ISODate
  todaySessions: SessionOption[]
  pastSessions: SessionOption[]
  sheet: AttendanceSheet | null
  absenceAlertPercent: number
}

// ── Grades ──────────────────────────────────────────────────────────────────
export interface SheetSummaryView {
  id: string
  groupCode: string
  programName: string
  level: number
  cycleLabel: string
  teacherName: string
  status: SheetStatus
  count: number
  filled: number
  submittedAt: ISODate | null
}

export interface SheetRowView {
  studentId: string
  name: string
  scores: Scores
  total: number | null
  label: string | null
  passed: boolean | null
  attendancePercent: number
  blockedFromFinal: boolean
  overdue: Dirhams
}

export interface GradeSheetView {
  id: string
  groupCode: string
  programName: string
  level: number
  cycleLabel: string
  teacherName: string
  status: SheetStatus
  submittedAt: ISODate | null
  approvedAt: ISODate | null
  approvedBy: string | null
  weights: Weights
  passMark: number
  rows: SheetRowView[]
  summary: { count: number; complete: number; passed: number; passRate: number; average: number }
  edits: { studentName: string; field: string; from: number | null; to: number | null; reason: string; by: string; at: ISODate }[]
}

// ── Certificates ────────────────────────────────────────────────────────────
export interface CertificateCandidate {
  studentId: string
  name: string
  groupId: string
  groupCode: string
  programName: string
  level: number
  total: number
  label: string
  overdue: Dirhams
}

export interface CertificatesView {
  eligible: CertificateCandidate[]
  withheld: CertificateCandidate[]
  issued: { certificate: Certificate; studentName: string; programName: string }[]
}

export interface CertificateView {
  certificate: Certificate
  studentName: string
  programName: string
  directorName: string
  completedOn: ISODate
}

export type VerifyView =
  | { found: false; serial: string }
  | { found: true; serial: string; studentName: string; programName: string; level: number; issuedAt: ISODate; status: Certificate['status']; revokeReason: string | null }

// ── Settings ────────────────────────────────────────────────────────────────
export interface SettingsView {
  today: ISODate
  settings: SettingsState
  programs: Program[]
  staff: { id: string; name: string; title: string; role: Role; canReceive: boolean }[]
}

export type VersionedKey = 'levelFee' | 'registrationFee' | 'siblingPercent' | 'fullPaymentPercent' | 'sessionRate'

// ── Student portal (preview of Phase 3) ─────────────────────────────────────
export interface PortalView {
  student: Student
  current: EnrollmentView | null
  attendance: { recorded: number; absent: number; late: number; percent: number }
  gradesHidden: boolean
  grades: GradeLine | null
  upcoming: { date: ISODate; timeText: string; roomName: string }[]
}

export type { DiscountKind, Quote }
