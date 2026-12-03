/**
 * The prototype's only DataSource: everything lives in memory and resets on reload (D-014).
 * This is the single module allowed to import src/mock.
 */
import { DEMO_USERS } from '../mock/catalog'
import { NOW_TIME, TODAY } from '../mock/clock'
import { buildStore } from '../mock/seed'
import { balance as computeBalance } from './logic/balance'
import { dailySummary, type CashEntry } from './logic/cashbox'
import { addDays, ageOn, formatDateLong, weekday } from './logic/dates'
import { gradeLabel, rowTotal, sheetSummary } from './logic/grades'
import { quote } from './logic/pricing'
import { findConflicts, freeOptions, PATTERN_DAYS, PATTERN_LABELS, SLOT_TIMES, type Block } from './logic/schedule'
import { effectiveValue } from './logic/settings'
import type { DataSource } from './source'
import type { AttendanceMark, Enrollment, Group, GradeSheet, Receipt, Role, Session, Student, Weights } from './types'
import type {
  AttendanceSheet, CashRow, CertificateCandidate, EnrollmentView, GradeLine, SessionOption, ScheduleBlockView,
} from './views'
import { formatTime } from './logic/dates'

const { store: s, demoStudentId } = buildStore()

let version = 0
const listeners = new Set<() => void>()
function changed() {
  version++
  listeners.forEach((l) => l())
}

let clockMinutes = 0
/** Each new receipt or record in this session gets a later minute, starting from the fixed «now». */
function nextTime() {
  const [h = 17, m = 10] = NOW_TIME.split(':').map(Number)
  const t = h * 60 + m + clockMinutes++
  return `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`
}

// ── Lookups ─────────────────────────────────────────────────────────────────
function must<T>(value: T | undefined, what: string): T {
  if (value === undefined) throw new Error(`${what} not found`)
  return value
}
const program = (id: string) => must(s.programs.find((p) => p.id === id), `program ${id}`)
const group = (id: string) => must(s.groups.find((g) => g.id === id), `group ${id}`)
const cycle = (id: string) => must(s.cycles.find((c) => c.id === id), `cycle ${id}`)
const staffName = (id: string | null) => s.staff.find((x) => x.id === id)?.name ?? '—'
const roomName = (id: string | null) => (id ? (s.rooms.find((r) => r.id === id)?.name ?? null) : null)
const branchName = (id: string) => s.branches.find((b) => b.id === id)?.name ?? ''
const student = (id: string) => s.students.find((x) => x.id === id)
const studentName = (id: string) => student(id)?.name ?? '—'
const weightsOf = (programId: string): Weights => s.settings.weightsByProgram[programId] ?? s.settings.weights

const userIdFor = (role: Role) => (role === 'student' ? demoStudentId : DEMO_USERS[role])

const timeText = (slot: 1 | 2) => `${formatTime(SLOT_TIMES[slot].from)} – ${formatTime(SLOT_TIMES[slot].to)}`
const scheduleText = (g: Group) => (g.pattern && g.slot ? `${PATTERN_LABELS[g.pattern]} · ${timeText(g.slot)}` : 'لم يُحدَّد موعدها بعد')
const cycleLabel = (cycleId: string) => {
  const c = cycle(cycleId)
  return `${formatDateLong(c.start).replace(/ \d{4}$/, '')} – ${formatDateLong(c.end)}`
}

const receiptsOf = (enrollmentId: string) => s.receipts.filter((r) => r.enrollmentId === enrollmentId)
const balanceOf = (e: Enrollment) =>
  computeBalance({ total: e.total, installments: e.installments, payments: receiptsOf(e.id).map((r) => r.amount), today: TODAY })

const countsTowardGroup = (e: Enrollment) => e.status === 'active' || e.status === 'pending' || e.status === 'completed'
const enrolledIn = (groupId: string) => s.enrollments.filter((e) => e.groupId === groupId && countsTowardGroup(e)).length

function payerName(e: Enrollment) {
  if (e.payer.kind === 'sponsor') {
    const id = e.payer.sponsorId
    return s.sponsors.find((x) => x.id === id)?.name ?? 'جهة راعية'
  }
  return studentName(e.studentId)
}

function enrollmentView(e: Enrollment): EnrollmentView {
  const g = group(e.groupId)
  const b = balanceOf(e)
  return {
    enrollment: e,
    group: g,
    program: program(e.programId),
    cycle: cycle(g.cycleId),
    teacherName: staffName(g.teacherId),
    roomName: roomName(g.roomId),
    scheduleText: scheduleText(g),
    payerName: payerName(e),
    balance: b,
    receipts: receiptsOf(e.id),
    blockedFromExam: e.status === 'active' && b.overdue > 0,
  }
}

const cycleRank = (cycleId: string) => s.cycles.findIndex((c) => c.id === cycleId)
function mainEnrollment(studentId: string): Enrollment | undefined {
  const mine = s.enrollments.filter((e) => e.studentId === studentId)
  const running = mine.find((e) => group(e.groupId).status === 'running')
  if (running) return running
  return [...mine].sort((a, b) => cycleRank(group(b.groupId).cycleId) - cycleRank(group(a.groupId).cycleId))[0]
}

function attendanceStats(studentId: string, groupId: string, excludeSessionId?: string) {
  const recorded = s.sessions.filter((x) => x.groupId === groupId && x.recordedAt && x.id !== excludeSessionId)
  let absent = 0
  let late = 0
  for (const x of recorded) {
    const m = x.marks[studentId]
    if (m === 'absent' || m === 'excused') absent++
    if (m === 'late') late++
  }
  const percentAbsent = recorded.length ? Math.round((absent / recorded.length) * 100) : 0
  return { recorded: recorded.length, absent, late, percentAbsent }
}

function nextReceiptNo() {
  const max = s.receipts.reduce((m, r) => Math.max(m, Number(r.no.split('-')[1])), 0)
  return `26-${String(max + 1).padStart(5, '0')}`
}

function sheetLine(sheet: GradeSheet, studentId: string): GradeLine | null {
  const row = sheet.rows.find((r) => r.studentId === studentId)
  if (!row) return null
  const g = group(sheet.groupId)
  const total = rowTotal(row)
  return {
    sheetId: sheet.id,
    groupCode: g.code,
    programName: program(g.programId).name,
    level: g.level,
    scores: { midterm: row.midterm, final: row.final, coursework: row.coursework },
    weights: weightsOf(g.programId),
    total,
    label: total === null ? null : gradeLabel(total, s.settings.bands, s.settings.passMark).label,
    sheetStatus: sheet.status,
  }
}

function sessionOption(x: Session): SessionOption {
  const g = group(x.groupId)
  const isNow = x.date === TODAY && SLOT_TIMES[x.slot].from <= NOW_TIME && NOW_TIME < SLOT_TIMES[x.slot].to
  return {
    id: x.id,
    label: `${g.code} · ${program(g.programId).name}`,
    date: x.date,
    groupCode: g.code,
    timeText: timeText(x.slot),
    recorded: !!x.recordedAt,
    isNow,
  }
}

function blocksOfCycle(cycleId: string): Block[] {
  return s.groups
    .filter((g) => g.cycleId === cycleId && g.pattern && g.slot && g.roomId && g.status !== 'finished')
    .map((g) => ({ groupId: g.id, pattern: g.pattern ?? 'A', slot: g.slot ?? 1, roomId: g.roomId ?? '', teacherId: g.teacherId }))
}

function blockView(g: Group): ScheduleBlockView {
  return { group: g, programName: program(g.programId).name, teacherName: staffName(g.teacherId), enrolled: enrolledIn(g.id) }
}

function cashRow(r: Receipt): CashRow {
  const e = s.enrollments.find((x) => x.id === r.enrollmentId)
  return {
    receipt: r,
    studentName: studentName(r.studentId),
    payerName: e ? payerName(e) : studentName(r.studentId),
    receiverName: staffName(r.receivedBy),
    requestedBy: r.cancelRequest ? staffName(r.cancelRequest.by) : null,
  }
}

function assertCan(ok: boolean, message: string) {
  if (!ok) throw new Error(message)
}

// ── The source ──────────────────────────────────────────────────────────────
export const mockSource: DataSource = {
  subscribe(listener) {
    listeners.add(listener)
    return () => listeners.delete(listener)
  },
  getVersion: () => version,
  today: () => TODAY,
  nowTime: () => NOW_TIME,

  userFor(role) {
    if (role === 'student') return { id: demoStudentId, name: studentName(demoStudentId), title: 'طالب' }
    const st = must(s.staff.find((x) => x.id === DEMO_USERS[role]), 'user')
    return { id: st.id, name: st.name, title: st.title }
  },

  canReceivePayments: (role) => role !== 'student' && role !== 'teacher' && s.settings.paymentReceivers.includes(DEMO_USERS[role]),

  // ── Dashboard ──
  dashboard() {
    const active = s.students.filter((x) => x.status === 'active')
    const entries: CashEntry[] = s.receipts
    const monthTotal = s.receipts.filter((r) => r.date >= '2026-12-01' && r.date <= TODAY).reduce((t, r) => t + r.amount, 0)
    const lastMonthTotal = s.receipts.filter((r) => r.date >= '2026-11-01' && r.date <= '2026-11-30').reduce((t, r) => t + r.amount, 0)
    const overdueByStudent = new Map<string, number>()
    for (const e of s.enrollments.filter((x) => x.status === 'active')) {
      const o = balanceOf(e).overdue
      if (o > 0) overdueByStudent.set(e.studentId, (overdueByStudent.get(e.studentId) ?? 0) + o)
    }
    const running = s.groups.filter((g) => g.cycleId === 'c3' && (g.status === 'running' || g.status === 'postponed'))
    const recorded = s.sessions.filter((x) => x.recordedAt)
    let marksAbsent = 0
    let marksTotal = 0
    for (const x of recorded) {
      const n = s.enrollments.filter((e) => e.groupId === x.groupId && e.status === 'active').length
      marksTotal += n
      marksAbsent += Object.values(x.marks).filter((m) => m === 'absent' || m === 'excused').length
    }
    const worstGroups = running
      .filter((g) => g.status === 'running')
      .map((g) => {
        const ses = recorded.filter((x) => x.groupId === g.id)
        const n = s.enrollments.filter((e) => e.groupId === g.id && e.status === 'active').length
        const abs = ses.reduce((t, x) => t + Object.values(x.marks).filter((m) => m === 'absent' || m === 'excused').length, 0)
        return { code: g.code, percent: ses.length && n ? Math.round((abs / (ses.length * n)) * 100) : 0 }
      })
      .sort((a, b) => b.percent - a.percent)
      .slice(0, 3)
    let alerts = 0
    for (const e of s.enrollments.filter((x) => x.status === 'active' && group(x.groupId).status === 'running')) {
      if (attendanceStats(e.studentId, e.groupId).percentAbsent >= s.settings.absenceAlertPercent) alerts++
    }
    const todays = s.sessions.filter((x) => x.date === TODAY)
    return {
      today: TODAY,
      activeStudents: active.length,
      activeByBranch: s.branches.map((b) => ({ name: b.name, count: active.filter((x) => x.branchId === b.id).length })),
      todaySummary: dailySummary(entries, TODAY),
      monthTotal,
      lastMonthTotal,
      overdueTotal: [...overdueByStudent.values()].reduce((t, v) => t + v, 0),
      overdueStudents: overdueByStudent.size,
      groups: running.map((g) => ({
        id: g.id, code: g.code, programName: program(g.programId).name, enrolled: enrolledIn(g.id), capacity: g.capacity, status: g.status,
      })),
      absencePercent: marksTotal ? Math.round((marksAbsent / marksTotal) * 100) : 0,
      absenceAlerts: alerts,
      worstGroups,
      newThisMonth: s.students.filter((x) => x.registeredAt >= '2026-12-01').length,
      pendingPayments: s.enrollments.filter((e) => e.status === 'pending').length,
      sessionsToday: {
        total: todays.length,
        recorded: todays.filter((x) => x.recordedAt).length,
        inProgress: todays.filter((x) => !x.recordedAt && SLOT_TIMES[x.slot].from <= NOW_TIME && NOW_TIME < SLOT_TIMES[x.slot].to).length,
        later: todays.filter((x) => !x.recordedAt && SLOT_TIMES[x.slot].from > NOW_TIME).length,
      },
    }
  },

  // ── Students ──
  studentRows(role) {
    const showPhone = role === 'director' || role === 'reception' || role === 'accountant'
    return s.students
      .map((x) => {
        const e = mainEnrollment(x.id)
        const mine = s.enrollments.filter((en) => en.studentId === x.id && en.status !== 'withdrawn')
        const bals = mine.map(balanceOf)
        return {
          id: x.id,
          name: x.name,
          phone: showPhone ? x.phone : null,
          status: x.status,
          branchName: branchName(x.branchId),
          programId: e?.programId ?? null,
          current: e ? `${program(e.programId).name} — المستوى ${e.level}` : null,
          groupCode: e ? group(e.groupId).code : null,
          overdue: mine.filter((en) => en.status === 'active').reduce((t, en) => t + balanceOf(en).overdue, 0),
          remaining: bals.reduce((t, b) => t + b.remaining, 0),
        }
      })
      .sort((a, b) => b.id.localeCompare(a.id))
  },

  studentProfile(id, role) {
    const x = student(id)
    if (!x) return null
    const mine = s.enrollments
      .filter((e) => e.studentId === id)
      .sort((a, b) => cycleRank(group(b.groupId).cycleId) - cycleRank(group(a.groupId).cycleId))
    const views = mine.map(enrollmentView)
    const grades = s.gradeSheets
      .filter((sh) => mine.some((e) => e.groupId === sh.groupId))
      .map((sh) => sheetLine(sh, id))
      .filter((l): l is GradeLine => l !== null)
    const sib = x.siblingOf ? student(x.siblingOf) : s.students.find((o) => o.siblingOf === id)
    const seeId = role === 'director' || role === 'reception'
    const seePhone = seeId || role === 'accountant'
    return {
      student: x,
      nationalId: seeId ? x.nationalId : null,
      phone: seePhone ? x.phone : null,
      guardianPhone: seePhone ? x.guardianPhone : null,
      age: ageOn(x.birthDate, TODAY),
      branchName: branchName(x.branchId),
      sibling: sib ? { id: sib.id, name: sib.name } : null,
      enrollments: views,
      grades,
      certificates: s.certificates.filter((c) => c.studentId === id),
      overdue: views.filter((v) => v.enrollment.status === 'active').reduce((t, v) => t + v.balance.overdue, 0),
      remaining: views.filter((v) => v.enrollment.status !== 'withdrawn').reduce((t, v) => t + v.balance.remaining, 0),
    }
  },

  // ── Registration & payments ──
  registrationOptions() {
    const st = s.settings
    return {
      today: TODAY,
      programs: s.programs.map((p) => ({ program: p, fee: effectiveValue(st.levelFees[p.id] ?? [], TODAY) ?? 0 })),
      registrationFee: effectiveValue(st.registrationFee, TODAY) ?? 0,
      groups: s.groups
        .filter((g) => g.status === 'open' || g.status === 'postponed')
        .map((g) => ({
          id: g.id, code: g.code, programId: g.programId, level: g.level,
          startDate: g.status === 'postponed' ? cycle('c4').start : cycle(g.cycleId).start,
          teacherName: staffName(g.teacherId), roomName: roomName(g.roomId), scheduleText: scheduleText(g),
          enrolled: enrolledIn(g.id), capacity: g.capacity, minSize: st.minGroupSize, branchName: branchName(g.branchId),
        })),
      siblingPercent: effectiveValue(st.siblingPercent, TODAY) ?? 0,
      fullPaymentPercent: effectiveValue(st.fullPaymentPercent, TODAY) ?? 0,
      discretionaryMax: st.discretionaryMax,
      firstInstallmentPercent: st.firstInstallmentPercent,
      secondDueAfterDays: st.secondDueAfterDays,
      sponsors: s.sponsors,
      students: s.students.filter((x) => x.status === 'active').map((x) => ({ id: x.id, name: x.name })),
    }
  },

  paymentQueue() {
    const items = []
    for (const e of s.enrollments) {
      if (e.status !== 'pending' && e.status !== 'active') continue
      const b = balanceOf(e)
      if (!b.nextDue) continue
      const pending = e.status === 'pending'
      const overdue = b.overdue > 0
      if (!pending && !overdue && b.nextDue.dueDate > addDays(TODAY, 7)) continue
      const g = group(e.groupId)
      items.push({
        enrollmentId: e.id,
        studentId: e.studentId,
        studentName: studentName(e.studentId),
        label: `${program(e.programId).name} — المستوى ${e.level} (${g.code})`,
        kind: pending ? ('first' as const) : ('installment' as const),
        amount: pending ? b.nextDue.amount : Math.max(b.overdue, b.nextDue.amount),
        dueDate: b.nextDue.dueDate,
        overdue,
      })
    }
    return items.sort((a, b) => (a.kind === b.kind ? a.dueDate.localeCompare(b.dueDate) : a.kind === 'first' ? -1 : 1))
  },

  paymentContext(enrollmentId) {
    const e = s.enrollments.find((x) => x.id === enrollmentId)
    if (!e) return null
    const view = enrollmentView(e)
    const suggested = view.balance.overdue > 0 ? view.balance.overdue : (view.balance.nextDue?.amount ?? 0)
    return { view, studentName: studentName(e.studentId), studentId: e.studentId, suggested }
  },

  receipt(no) {
    const r = s.receipts.find((x) => x.no === no)
    if (!r) return null
    const e = must(s.enrollments.find((x) => x.id === r.enrollmentId), 'enrollment')
    const g = group(e.groupId)
    const earlier = s.receipts.filter((x) => x.enrollmentId === e.id && (x.date < r.date || (x.date === r.date && x.no <= r.no)))
    const paidUpTo = earlier.reduce((t, x) => t + x.amount, 0)
    const instNo = e.installments.length === 1 ? 'المبلغ كاملاً' : paidUpTo - r.amount <= 0 ? 'القسط الأول' : 'القسط الثاني'
    return {
      receipt: r,
      studentName: studentName(r.studentId),
      studentId: r.studentId,
      payerName: payerName(e),
      receiverName: staffName(r.receivedBy),
      purpose: `${instNo} — ${program(e.programId).name}، المستوى ${e.level} (مجموعة ${g.code})`,
      remainingAfter: Math.max(0, e.total - paidUpTo),
      branchName: branchName(g.branchId),
      reversal: s.receipts.find((x) => x.reversalOf === r.no) ?? null,
      original: r.reversalOf ? (s.receipts.find((x) => x.no === r.reversalOf) ?? null) : null,
    }
  },

  cashbox(date) {
    const rows = s.receipts.filter((r) => r.date === date).sort((a, b) => b.no.localeCompare(a.no)).map(cashRow)
    const receivers = s.settings.paymentReceivers
    return {
      date,
      today: TODAY,
      summary: dailySummary(s.receipts, date),
      rows,
      pendingCancels: s.receipts.filter((r) => r.status === 'cancel_requested').map(cashRow),
      closeRequired: receivers.some((id) => id !== 'u-dir'),
      receiverNames: receivers.map(staffName),
    }
  },

  // ── Schedule ──
  schedule(cycleId, role) {
    const teacherId = role === 'teacher' ? DEMO_USERS.teacher : null
    const inCycle = s.groups.filter(
      (g) => (g.cycleId === cycleId || (cycleId === 'c4' && g.status === 'postponed')) && g.status !== 'finished' && (!teacherId || g.teacherId === teacherId),
    )
    return {
      cycles: [
        { id: 'c3', label: `الدورة الحالية (${cycleLabel('c3')})` },
        { id: 'c4', label: `الدورة القادمة (${cycleLabel('c4')})` },
      ],
      cycleId,
      branches: s.branches,
      rooms: s.rooms,
      teachers: s.staff.filter((x) => x.role === 'teacher').map((x) => ({ id: x.id, name: x.name, specialty: x.specialty ?? '' })),
      blocks: inCycle.filter((g) => g.pattern && g.slot && g.roomId && g.status !== 'postponed').map(blockView),
      unscheduled: inCycle.filter((g) => !g.roomId && g.status === 'open').map(blockView),
      groups: inCycle.map((g) => ({ ...blockView(g), roomName: roomName(g.roomId), scheduleText: scheduleText(g), minSize: s.settings.minGroupSize })),
    }
  },

  scheduleConflicts(input) {
    return findConflicts(blocksOfCycle(group(input.groupId).cycleId), input)
  },

  freeSlots(input, branchId) {
    const rooms = s.rooms.filter((r) => r.branchId === branchId).map((r) => r.id)
    return freeOptions(blocksOfCycle(group(input.groupId).cycleId), input, rooms)
  },

  // ── Attendance ──
  attendance(role, sessionId) {
    const teacherId = role === 'teacher' ? DEMO_USERS.teacher : null
    const mine = s.sessions.filter((x) => !teacherId || group(x.groupId).teacherId === teacherId)
    const todaySessions = mine.filter((x) => x.date === TODAY).sort((a, b) => a.slot - b.slot).map(sessionOption)
    const pastSessions = mine
      .filter((x) => x.date < TODAY)
      .sort((a, b) => (a.date === b.date ? a.slot - b.slot : b.date.localeCompare(a.date)))
      .slice(0, teacherId ? 8 : 14)
      .map(sessionOption)
    const chosenId =
      sessionId ??
      todaySessions.find((x) => x.isNow && !x.recorded)?.id ??
      todaySessions.find((x) => x.isNow)?.id ??
      todaySessions[0]?.id ??
      null
    const x = chosenId ? mine.find((m) => m.id === chosenId) : undefined
    let sheet: AttendanceSheet | null = null
    if (x) {
      const g = group(x.groupId)
      const opt = sessionOption(x)
      sheet = {
        sessionId: x.id,
        date: x.date,
        isToday: x.date === TODAY,
        isNow: opt.isNow,
        groupCode: g.code,
        programName: program(g.programId).name,
        level: g.level,
        roomName: roomName(g.roomId) ?? '',
        timeText: opt.timeText,
        recordedAt: x.recordedAt,
        students: s.enrollments
          .filter((e) => e.groupId === g.id && e.status === 'active')
          .map((e) => {
            const st = attendanceStats(e.studentId, g.id)
            const mark: AttendanceMark = x.marks[e.studentId] ?? 'present'
            return {
              id: e.studentId,
              name: studentName(e.studentId),
              mark,
              absencePercent: st.percentAbsent,
              alert: st.percentAbsent >= s.settings.absenceAlertPercent,
            }
          })
          .sort((a, b) => a.name.localeCompare(b.name, 'ar')),
      }
    }
    return { today: TODAY, todaySessions, pastSessions, sheet, absenceAlertPercent: s.settings.absenceAlertPercent }
  },

  // ── Grades ──
  gradeSheets(role) {
    const teacherId = role === 'teacher' ? DEMO_USERS.teacher : null
    const order = { submitted: 0, draft: 1, approved: 2 } as const
    return s.gradeSheets
      .filter((sh) => !teacherId || group(sh.groupId).teacherId === teacherId)
      .sort(
        (a, b) =>
          order[a.status] - order[b.status] || cycleRank(group(b.groupId).cycleId) - cycleRank(group(a.groupId).cycleId),
      )
      .map((sh) => {
        const g = group(sh.groupId)
        return {
          id: sh.id,
          groupCode: g.code,
          programName: program(g.programId).name,
          level: g.level,
          cycleLabel: cycleLabel(g.cycleId),
          teacherName: staffName(g.teacherId),
          status: sh.status,
          count: sh.rows.length,
          filled: sh.rows.filter((r) => rowTotal(r) !== null).length,
          submittedAt: sh.submittedAt,
        }
      })
  },

  gradeSheet(id) {
    const sh = s.gradeSheets.find((x) => x.id === id)
    if (!sh) return null
    const g = group(sh.groupId)
    const running = g.status === 'running'
    return {
      id: sh.id,
      groupCode: g.code,
      programName: program(g.programId).name,
      level: g.level,
      cycleLabel: cycleLabel(g.cycleId),
      teacherName: staffName(g.teacherId),
      status: sh.status,
      submittedAt: sh.submittedAt,
      approvedAt: sh.approvedAt,
      approvedBy: sh.approvedBy ? staffName(sh.approvedBy) : null,
      weights: weightsOf(g.programId),
      passMark: s.settings.passMark,
      rows: sh.rows
        .map((r) => {
          const total = rowTotal(r)
          const verdict = total === null ? null : gradeLabel(total, s.settings.bands, s.settings.passMark)
          const e = s.enrollments.find((x) => x.studentId === r.studentId && x.groupId === g.id)
          const overdue = e ? balanceOf(e).overdue : 0
          return {
            studentId: r.studentId,
            name: studentName(r.studentId),
            scores: { midterm: r.midterm, final: r.final, coursework: r.coursework },
            total,
            label: verdict?.label ?? null,
            passed: verdict?.passed ?? null,
            attendancePercent: r.attendancePercent ?? 100 - attendanceStats(r.studentId, g.id).percentAbsent,
            blockedFromFinal: running && overdue > 0,
            overdue,
          }
        })
        .sort((a, b) => a.name.localeCompare(b.name, 'ar')),
      summary: sheetSummary(sh.rows, s.settings.passMark),
      edits: sh.edits.map((ed) => ({
        studentName: studentName(ed.studentId),
        field: { midterm: 'النصفي', final: 'النهائي', coursework: 'الأعمال والحضور' }[ed.field],
        from: ed.from, to: ed.to, reason: ed.reason, by: staffName(ed.by), at: ed.at,
      })),
    }
  },

  // ── Certificates ──
  certificates() {
    const eligible: CertificateCandidate[] = []
    const withheld: CertificateCandidate[] = []
    for (const sh of s.gradeSheets.filter((x) => x.status === 'approved')) {
      const g = group(sh.groupId)
      for (const r of sh.rows) {
        const total = rowTotal(r)
        if (total === null) continue
        const v = gradeLabel(total, s.settings.bands, s.settings.passMark)
        if (!v.passed) continue
        if (s.certificates.some((c) => c.studentId === r.studentId && c.groupId === g.id && c.status === 'valid')) continue
        const e = s.enrollments.find((x) => x.studentId === r.studentId && x.groupId === g.id)
        const b = e ? balanceOf(e) : null
        const item = {
          studentId: r.studentId, name: studentName(r.studentId), groupId: g.id, groupCode: g.code,
          programName: program(g.programId).name, level: g.level, total, label: v.label, overdue: b?.remaining ?? 0,
        }
        if (b?.fullyPaid) eligible.push(item)
        else withheld.push(item)
      }
    }
    return {
      eligible,
      withheld,
      issued: [...s.certificates]
        .sort((a, b) => b.serial.localeCompare(a.serial))
        .map((c) => ({ certificate: c, studentName: studentName(c.studentId), programName: program(c.programId).name })),
    }
  },

  certificate(serial) {
    const c = s.certificates.find((x) => x.serial === serial)
    if (!c) return null
    return {
      certificate: c,
      studentName: studentName(c.studentId),
      programName: program(c.programId).name,
      directorName: staffName('u-dir'),
      completedOn: cycle(group(c.groupId).cycleId).end,
    }
  },

  verify(serial) {
    const c = s.certificates.find((x) => x.serial === serial.trim().toUpperCase())
    if (!c) return { found: false, serial }
    return {
      found: true, serial: c.serial, studentName: studentName(c.studentId), programName: program(c.programId).name,
      level: c.level, issuedAt: c.issuedAt, status: c.status, revokeReason: c.revokeReason,
    }
  },

  // ── Settings ──
  settings() {
    return {
      today: TODAY,
      settings: s.settings,
      programs: s.programs,
      staff: s.staff
        .filter((x) => x.role !== 'teacher')
        .map((x) => ({ id: x.id, name: x.name, title: x.title, role: x.role, canReceive: s.settings.paymentReceivers.includes(x.id) })),
    }
  },

  // ── Student portal ──
  portal() {
    const x = must(student(demoStudentId), 'demo student')
    const e = mainEnrollment(x.id)
    const current = e ? enrollmentView(e) : null
    const st = e ? attendanceStats(x.id, e.groupId) : { recorded: 0, absent: 0, late: 0, percentAbsent: 0 }
    const sheet = e ? s.gradeSheets.find((sh) => sh.groupId === e.groupId) : undefined
    const g = e ? group(e.groupId) : null
    const upcoming: { date: string; timeText: string; roomName: string }[] = []
    if (g?.pattern && g.slot) {
      for (let d = TODAY; upcoming.length < 3 && d <= cycle(g.cycleId).end; d = addDays(d, 1)) {
        if (!PATTERN_DAYS[g.pattern].includes(weekday(d))) continue
        if (d === TODAY && SLOT_TIMES[g.slot].to <= NOW_TIME) continue
        upcoming.push({ date: d, timeText: timeText(g.slot), roomName: roomName(g.roomId) ?? '' })
      }
    }
    return {
      student: x,
      current,
      attendance: { recorded: st.recorded, absent: st.absent, late: st.late, percent: 100 - st.percentAbsent },
      gradesHidden: !!current && !current.balance.fullyPaid,
      grades: sheet ? sheetLine(sheet, x.id) : null,
      upcoming,
    }
  },

  // ── Actions ──
  registerStudent(input, role) {
    assertCan(role === 'director' || role === 'reception' || role === 'accountant', 'لا يملك هذا الدور صلاحية التسجيل')
    const g = group(input.groupId)
    const branch = must(s.branches.find((b) => b.id === g.branchId), 'branch')
    const prefix = `26-${branch.code}-`
    const seq = s.students.filter((x) => x.id.startsWith(prefix)).reduce((m, x) => Math.max(m, Number(x.id.slice(prefix.length))), 0) + 1
    const st: Student = {
      id: `${prefix}${String(seq).padStart(4, '0')}`,
      name: input.name.trim(),
      gender: input.gender,
      birthDate: input.birthDate,
      nationalId: input.nationalId,
      phone: input.phone,
      guardianPhone: input.guardianPhone,
      qualification: input.qualification,
      branchId: g.branchId,
      status: 'pending',
      registeredAt: TODAY,
      siblingOf: input.siblingId,
      note: null,
    }
    s.students.push(st)
    const opts = this.registrationOptions()
    const q = quote({
      levelFee: opts.programs.find((p) => p.program.id === g.programId)?.fee ?? 0,
      registrationFee: opts.registrationFee,
      payInFull: input.payInFull,
      siblingPercent: input.siblingId ? opts.siblingPercent : null,
      fullPaymentPercent: opts.fullPaymentPercent,
      discretionaryPercent: role === 'director' ? input.discretionaryPercent : null,
      discretionaryMax: opts.discretionaryMax,
      firstInstallmentPercent: opts.firstInstallmentPercent,
      secondDueAfterDays: opts.secondDueAfterDays,
      today: TODAY,
      levelStart: g.status === 'postponed' ? cycle('c4').start : cycle(g.cycleId).start,
    })
    const e: Enrollment = {
      id: `e-${s.enrollments.length + 1}`,
      studentId: st.id, groupId: g.id, programId: g.programId, level: g.level, createdAt: TODAY, createdBy: userIdFor(role),
      status: 'pending',
      payer: input.payerSponsorId ? { kind: 'sponsor', sponsorId: input.payerSponsorId } : { kind: 'student' },
      levelFee: q.levelFee, discount: q.discount, registrationFee: q.registrationFee, total: q.total, installments: q.installments,
    }
    s.enrollments.push(e)
    changed()
    return { studentId: st.id, enrollmentId: e.id }
  },

  receivePayment(input, role) {
    assertCan(this.canReceivePayments(role), 'استلام الأموال صلاحية غير ممنوحة لهذا المستخدم')
    const e = must(s.enrollments.find((x) => x.id === input.enrollmentId), 'enrollment')
    assertCan(Number.isInteger(input.amount) && input.amount > 0, 'المبلغ غير صحيح')
    const r: Receipt = {
      no: nextReceiptNo(),
      date: TODAY,
      time: nextTime(),
      enrollmentId: e.id,
      studentId: e.studentId,
      amount: input.amount,
      method: input.method,
      transferRef: input.method === 'transfer' ? input.transferRef : null,
      receivedBy: userIdFor(role),
      kind: 'payment',
      reversalOf: null,
      status: 'valid',
      cancelRequest: null,
      cancelledBy: null,
      reversedBy: null,
    }
    s.receipts.push(r)
    if (e.status === 'pending') {
      e.status = 'active'
      const st = student(e.studentId)
      if (st && st.status === 'pending') st.status = 'active'
    }
    changed()
    return { receiptNo: r.no }
  },

  requestCancel(receiptNo, reason, role) {
    assertCan(role === 'accountant' || role === 'director', 'لا يملك هذا الدور طلب الإلغاء')
    assertCan(reason.trim().length >= 5, 'اكتب سبب الإلغاء')
    const r = must(s.receipts.find((x) => x.no === receiptNo), 'receipt')
    assertCan(r.kind === 'payment' && r.status === 'valid', 'لا يمكن طلب إلغاء هذا الإيصال')
    r.status = 'cancel_requested'
    r.cancelRequest = { by: userIdFor(role), reason: reason.trim(), at: TODAY }
    changed()
  },

  approveCancel(receiptNo, role) {
    assertCan(role === 'director', 'اعتماد الإلغاء للمدير فقط')
    const r = must(s.receipts.find((x) => x.no === receiptNo), 'receipt')
    assertCan(r.status === 'cancel_requested', 'لا يوجد طلب إلغاء لهذا الإيصال')
    r.status = 'cancelled'
    r.cancelledBy = userIdFor(role)
    r.reversedBy = userIdFor(role)
    const rev: Receipt = {
      ...r, no: nextReceiptNo(), date: TODAY, time: nextTime(), amount: -r.amount, kind: 'reversal', reversalOf: r.no,
      status: 'valid', cancelRequest: null, cancelledBy: null, reversedBy: userIdFor(role),
    }
    s.receipts.push(rev)
    changed()
    return { reversalNo: rev.no }
  },

  rejectCancel(receiptNo, role) {
    assertCan(role === 'director', 'للمدير فقط')
    const r = must(s.receipts.find((x) => x.no === receiptNo), 'receipt')
    r.status = 'valid'
    r.cancelRequest = null
    changed()
  },

  saveAttendance(sessionId, marks, role) {
    const x = must(s.sessions.find((m) => m.id === sessionId), 'session')
    assertCan(role === 'director' || role === 'teacher', 'تسجيل الحضور للمعلم والمدير')
    if (x.date < TODAY) {
      assertCan(role === 'director', 'تعديل حضور يوم سابق للمدير فقط')
      x.editedAfterDay = { by: userIdFor(role), at: TODAY }
    }
    x.marks = { ...marks }
    x.recordedAt = x.recordedAt ?? nextTime()
    x.recordedBy = x.recordedBy ?? userIdFor(role)
    changed()
  },

  setScore(sheetId, studentId, field, value) {
    const sh = must(s.gradeSheets.find((x) => x.id === sheetId), 'sheet')
    assertCan(sh.status === 'draft', 'الكشف أُرسل ولا يُعدَّل من هنا')
    const row = must(sh.rows.find((r) => r.studentId === studentId), 'row')
    row[field] = value
    changed()
  },

  submitSheet(sheetId) {
    const sh = must(s.gradeSheets.find((x) => x.id === sheetId), 'sheet')
    sh.status = 'submitted'
    sh.submittedAt = TODAY
    changed()
  },

  approveSheet(sheetId, role) {
    assertCan(role === 'director', 'اعتماد الدرجات للمدير فقط')
    const sh = must(s.gradeSheets.find((x) => x.id === sheetId), 'sheet')
    sh.status = 'approved'
    sh.approvedAt = TODAY
    sh.approvedBy = userIdFor(role)
    changed()
  },

  amendScore(sheetId, studentId, field, value, reason, role) {
    assertCan(role === 'director', 'تعديل الدرجات بعد الاعتماد للمدير فقط')
    assertCan(reason.trim().length >= 5, 'اكتب سبب التعديل')
    const sh = must(s.gradeSheets.find((x) => x.id === sheetId), 'sheet')
    const row = must(sh.rows.find((r) => r.studentId === studentId), 'row')
    sh.edits.push({ studentId, field, from: row[field], to: value, reason: reason.trim(), by: userIdFor(role), at: TODAY })
    row[field] = value
    changed()
  },

  issueCertificate(studentId, groupId) {
    const g = group(groupId)
    const sh = must(s.gradeSheets.find((x) => x.groupId === groupId && x.status === 'approved'), 'approved sheet')
    const row = must(sh.rows.find((r) => r.studentId === studentId), 'row')
    const total = must(rowTotal(row) ?? undefined, 'total')
    const max = s.certificates.reduce((m, c) => Math.max(m, Number(c.serial.split('-')[2])), 0)
    const serial = `C-26-${String(max + 1).padStart(4, '0')}`
    s.certificates.push({
      serial, studentId, programId: g.programId, level: g.level, groupId, total,
      label: gradeLabel(total, s.settings.bands, s.settings.passMark).label, issuedAt: TODAY, status: 'valid', revokeReason: null,
    })
    changed()
    return { serial }
  },

  addBlock(input) {
    assertCan(this.scheduleConflicts(input).length === 0, 'يوجد تعارض في هذا الموعد')
    const g = group(input.groupId)
    g.pattern = input.pattern
    g.slot = input.slot
    g.roomId = input.roomId
    g.teacherId = input.teacherId
    g.capacity = Math.min(50, s.rooms.find((r) => r.id === input.roomId)?.capacity ?? 25)
    changed()
  },

  saveVersioned(key, programId, value, effectiveFrom) {
    const st = s.settings
    const list =
      key === 'levelFee' ? (st.levelFees[programId ?? ''] ??= [])
      : key === 'registrationFee' ? st.registrationFee
      : key === 'siblingPercent' ? st.siblingPercent
      : key === 'fullPaymentPercent' ? st.fullPaymentPercent
      : st.sessionRate
    const same = list.findIndex((v) => v.effectiveFrom === effectiveFrom)
    if (same >= 0) list.splice(same, 1)
    list.push({ value, effectiveFrom })
    list.sort((a, b) => a.effectiveFrom.localeCompare(b.effectiveFrom))
    changed()
  },

  saveGradeRules(rules) {
    s.settings.weights = rules.weights
    s.settings.bands = rules.bands
    s.settings.passMark = rules.passMark
    changed()
  },

  setDiscretionaryMax(percent) {
    s.settings.discretionaryMax = percent
    changed()
  },

  setReceiver(staffId, on) {
    if (staffId === 'u-dir') return
    const list = s.settings.paymentReceivers
    if (on && !list.includes(staffId)) list.push(staffId)
    if (!on) s.settings.paymentReceivers = list.filter((x) => x !== staffId)
    changed()
  },
}
