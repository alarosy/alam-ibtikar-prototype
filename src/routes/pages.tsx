/**
 * Route containers: read from the DataSource, pass props and actions to pages.
 * In Phase 1 these disappear — Laravel controllers hand the same props to the same pages through Inertia.
 */
import { useState } from 'react'
import { useLocation, useNavigate, useParams } from 'react-router'
import { can, HOME } from '../auth/roles'
import { useRole } from '../auth/RoleContext'
import { useData } from '../data/DataProvider'
import { formatDayMonth } from '../data/logic/dates'
import { AttendancePage } from '../pages/attendance/AttendancePage'
import { CashboxPage } from '../pages/cashbox/CashboxPage'
import { CertificatePrintPage } from '../pages/certificates/CertificatePrintPage'
import { CertificatesPage } from '../pages/certificates/CertificatesPage'
import { VerifyPage } from '../pages/certificates/VerifyPage'
import { DashboardPage } from '../pages/dashboard/DashboardPage'
import { GradeSheetPage } from '../pages/grades/GradeSheetPage'
import { GradesPage } from '../pages/grades/GradesPage'
import { LoginPage } from '../pages/login/LoginPage'
import { PaymentsPage } from '../pages/payments/PaymentsPage'
import { ReceivePaymentPage } from '../pages/payments/ReceivePaymentPage'
import { PortalPage } from '../pages/portal/PortalPage'
import { ReceiptPage } from '../pages/receipts/ReceiptPage'
import { SchedulePage } from '../pages/schedule/SchedulePage'
import { SettingsPage } from '../pages/settings/SettingsPage'
import { RegisterPage } from '../pages/students/RegisterPage'
import { StudentProfilePage } from '../pages/students/StudentProfilePage'
import { StudentsPage } from '../pages/students/StudentsPage'
import { NotFoundPage } from '../pages/system/SystemPages'

const useDateText = () => {
  const data = useData()
  return `${formatDayMonth(data.today())} 2026، الساعة 5:10 م`
}

export function DashboardRoute() {
  const data = useData()
  const { role } = useRole()
  return <DashboardPage view={data.dashboard()} firstName={data.userFor(role).name.split(' ')[0] ?? ''} minGroupSize={data.settings().settings.minGroupSize} />
}

export function StudentsRoute() {
  const data = useData()
  const { role } = useRole()
  return (
    <StudentsPage
      rows={data.studentRows(role)}
      programs={data.registrationOptions().programs.map((p) => p.program)}
      canCreate={can(role, 'students.create')}
      showMoney={role === 'director' || role === 'accountant' || role === 'reception'}
      showPhone={role !== 'teacher' && role !== 'student'}
    />
  )
}

export function StudentProfileRoute() {
  const data = useData()
  const { role } = useRole()
  const { id = '' } = useParams()
  const profile = data.studentProfile(id, role)
  if (!profile) return <NotFoundPage homePath="/students" what="هذا الطالب" />
  return <StudentProfilePage profile={profile} canReceive={data.canReceivePayments(role)} canEnroll={can(role, 'students.create')} />
}

export function RegisterRoute() {
  const data = useData()
  const { role } = useRole()
  return (
    <RegisterPage
      key={role}
      options={data.registrationOptions()}
      canReceive={data.canReceivePayments(role)}
      canGiveDiscretionary={role === 'director'}
      onRegister={(input) => data.registerStudent(input, role)}
      onReceive={(input) => data.receivePayment(input, role)}
    />
  )
}

export function PaymentsRoute() {
  const data = useData()
  const { role } = useRole()
  return <PaymentsPage items={data.paymentQueue()} canReceive={data.canReceivePayments(role)} receiverNames={data.cashbox(data.today()).receiverNames} />
}

export function ReceivePaymentRoute() {
  const data = useData()
  const { role } = useRole()
  const { enrollmentId = '' } = useParams()
  const ctx = data.paymentContext(enrollmentId)
  if (!data.canReceivePayments(role)) return <NotFoundPage homePath={HOME[role]} what="صلاحية الاستلام لهذا الدور" />
  if (!ctx) return <NotFoundPage homePath="/payments" what="هذا التسجيل" />
  return <ReceivePaymentPage ctx={ctx} onReceive={(input) => data.receivePayment(input, role)} />
}

export function ReceiptRoute() {
  const data = useData()
  const { no = '' } = useParams()
  const location = useLocation()
  const view = data.receipt(no)
  if (!view) return <NotFoundPage homePath="/cashbox" what="هذا الإيصال" />
  const from = (location.state as { from?: string } | null)?.from
  return <ReceiptPage view={view} backTo={from ?? `/students/${view.studentId}`} />
}

export function CashboxRoute() {
  const data = useData()
  const { role } = useRole()
  const [date, setDate] = useState(data.today())
  return (
    <CashboxPage
      view={data.cashbox(date)}
      canRequestCancel={can(role, 'receipts.requestCancel')}
      canApproveCancel={can(role, 'receipts.approveCancel')}
      onDateChange={setDate}
      onRequestCancel={(no, reason) => data.requestCancel(no, reason, role)}
      onApprove={(no) => data.approveCancel(no, role)}
      onReject={(no) => data.rejectCancel(no, role)}
    />
  )
}

export function ScheduleRoute() {
  const data = useData()
  const { role } = useRole()
  const [cycleId, setCycleId] = useState('c3')
  return (
    <SchedulePage
      key={role}
      view={data.schedule(cycleId, role)}
      canEdit={can(role, 'schedule.edit')}
      isTeacher={role === 'teacher'}
      onCycleChange={setCycleId}
      conflictsFor={(input) => data.scheduleConflicts(input)}
      freeSlotsFor={(input, branchId) => data.freeSlots(input, branchId)}
      onAdd={(input) => data.addBlock(input)}
    />
  )
}

export function AttendanceRoute() {
  const data = useData()
  const { role } = useRole()
  const [sessionId, setSessionId] = useState<string | null>(null)
  return (
    <AttendancePage
      key={role}
      view={data.attendance(role, sessionId)}
      canEditPast={can(role, 'attendance.editPast')}
      onSelect={setSessionId}
      onSave={(id, marks) => data.saveAttendance(id, marks, role)}
    />
  )
}

export function GradesRoute() {
  const data = useData()
  const { role } = useRole()
  return <GradesPage sheets={data.gradeSheets(role)} isDirector={can(role, 'grades.approve')} />
}

export function GradeSheetRoute() {
  const data = useData()
  const { role } = useRole()
  const { id = '' } = useParams()
  const view = data.gradeSheet(id)
  if (!view) return <NotFoundPage homePath="/grades" what="هذا الكشف" />
  return (
    <GradeSheetPage
      view={view}
      canEdit={can(role, 'grades.enter')}
      canApprove={can(role, 'grades.approve')}
      canAmend={can(role, 'grades.approve')}
      onSetScore={(sid, field, value) => data.setScore(id, sid, field, value)}
      onSubmit={() => data.submitSheet(id)}
      onApprove={() => data.approveSheet(id, role)}
      onAmend={(sid, field, value, reason) => data.amendScore(id, sid, field, value, reason, role)}
    />
  )
}

export function CertificatesRoute() {
  const data = useData()
  const navigate = useNavigate()
  return (
    <CertificatesPage
      view={data.certificates()}
      onIssue={(c) => {
        const { serial } = data.issueCertificate(c.studentId, c.groupId)
        navigate(`/certificates/${serial}`)
      }}
    />
  )
}

const verifyUrl = (serial: string) => `${window.location.origin}${window.location.pathname}#/verify/${serial}`

export function CertificatePrintRoute() {
  const data = useData()
  const { serial = '' } = useParams()
  const view = data.certificate(serial)
  if (!view) return <NotFoundPage homePath="/certificates" what="هذه الشهادة" />
  return <CertificatePrintPage view={view} verifyUrl={verifyUrl(serial)} />
}

export function VerifyRoute() {
  const data = useData()
  const navigate = useNavigate()
  const dateText = useDateText()
  const { serial } = useParams()
  return <VerifyPage key={serial ?? ''} view={serial ? data.verify(serial) : null} dateText={dateText} onCheck={(s) => navigate(`/verify/${encodeURIComponent(s)}`)} />
}

export function SettingsRoute() {
  const data = useData()
  return (
    <SettingsPage
      view={data.settings()}
      onSaveVersioned={(k, p, v, d) => data.saveVersioned(k, p, v, d)}
      onSaveGradeRules={(r) => data.saveGradeRules(r)}
      onSetDiscretionaryMax={(v) => data.setDiscretionaryMax(v)}
      onSetReceiver={(id, on) => data.setReceiver(id, on)}
    />
  )
}

export function PortalRoute() {
  const data = useData()
  return <PortalPage view={data.portal()} />
}

export function LoginRoute() {
  const { role, setRole } = useRole()
  const navigate = useNavigate()
  const dateText = useDateText()
  return <LoginPage key={role} role={role} dateText={dateText} needsTwoFactor={role === 'director'} onRoleChange={setRole} onLogin={() => navigate(HOME[role])} />
}
