import type { ISODate, Role, Scores } from './types'
import type {
  AttendanceView, BlockInput, CashboxView, CertificatesView, CertificateView, CurrentUser, DashboardView, GradeSheetView,
  PaymentContext, PaymentInput, PaymentQueueItem, PortalView, ReceiptView, RegistrationInput, RegistrationOptions,
  ScheduleView, SettingsView, SheetSummaryView, StudentProfile, StudentRow, VerifyView, VersionedKey,
} from './views'
import type { Conflict } from './logic/schedule'

/**
 * Everything a page can read or do. The prototype has one implementation (mockSource, in memory);
 * Phase 1 replaces it with Laravel controllers behind Inertia.
 */
export interface DataSource {
  subscribe(listener: () => void): () => void
  getVersion(): number

  today(): ISODate
  nowTime(): string
  userFor(role: Role): CurrentUser
  canReceivePayments(role: Role): boolean

  // reads
  dashboard(): DashboardView
  studentRows(role: Role): StudentRow[]
  studentProfile(id: string, role: Role): StudentProfile | null
  registrationOptions(): RegistrationOptions
  paymentQueue(): PaymentQueueItem[]
  paymentContext(enrollmentId: string): PaymentContext | null
  receipt(no: string): ReceiptView | null
  cashbox(date: ISODate): CashboxView
  schedule(cycleId: string, role: Role): ScheduleView
  scheduleConflicts(input: BlockInput): Conflict[]
  freeSlots(input: Pick<BlockInput, 'groupId' | 'teacherId'>, branchId: string): Omit<BlockInput, 'groupId' | 'teacherId'>[]
  attendance(role: Role, sessionId: string | null): AttendanceView
  gradeSheets(role: Role): SheetSummaryView[]
  gradeSheet(id: string): GradeSheetView | null
  certificates(): CertificatesView
  certificate(serial: string): CertificateView | null
  verify(serial: string): VerifyView
  settings(): SettingsView
  portal(): PortalView

  // actions (all logged with the acting user in Phase 1)
  registerStudent(input: RegistrationInput, role: Role): { studentId: string; enrollmentId: string }
  receivePayment(input: PaymentInput, role: Role): { receiptNo: string }
  requestCancel(receiptNo: string, reason: string, role: Role): void
  approveCancel(receiptNo: string, role: Role): { reversalNo: string }
  rejectCancel(receiptNo: string, role: Role): void
  saveAttendance(sessionId: string, marks: Record<string, 'absent' | 'late' | 'excused'>, role: Role): void
  setScore(sheetId: string, studentId: string, field: keyof Scores, value: number | null): void
  submitSheet(sheetId: string): void
  approveSheet(sheetId: string, role: Role): void
  amendScore(sheetId: string, studentId: string, field: keyof Scores, value: number | null, reason: string, role: Role): void
  issueCertificate(studentId: string, groupId: string): { serial: string }
  addBlock(input: BlockInput): void
  saveVersioned(key: VersionedKey, programId: string | null, value: number, effectiveFrom: ISODate): void
  saveGradeRules(rules: Pick<SettingsView['settings'], 'weights' | 'bands' | 'passMark'>): void
  setDiscretionaryMax(percent: number): void
  setReceiver(staffId: string, on: boolean): void
}
