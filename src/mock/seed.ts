/**
 * Builds the whole fake institute from a fixed seed, so every run shows exactly the same data.
 * Only data/mockSource.ts may import this module.
 */
import { addDays, weekday } from '../data/logic/dates'
import { gradeLabel, rowTotal } from '../data/logic/grades'
import { quote } from '../data/logic/pricing'
import { PATTERN_DAYS } from '../data/logic/schedule'
import { effectiveValue } from '../data/logic/settings'
import type {
  AttendanceMark, Certificate, Enrollment, EnrollmentStatus, GradeRow, GradeSheet, Group, ISODate,
  Payer, Receipt, Session, Store, Student, Weights,
} from '../data/types'
import { BRANCHES, CYCLES, GROUP_DEFS, PROGRAMS, ROOMS, SPONSORS, STAFF, initialSettings } from './catalog'
import { TODAY } from './clock'
import { FAMILY, FEMALE, MALE, QUALIFICATIONS } from './names'
import { createRng } from './rng'

interface DraftReceipt extends Omit<Receipt, 'no'> {
  key: string
}

export interface Seeded {
  store: Store
  /** the student shown under the «الطالب» role: owes the second installment */
  demoStudentId: string
}

export function buildStore(): Seeded {
  const rng = createRng(20261206)
  const settings = initialSettings()
  const cycleById = new Map(CYCLES.map((c) => [c.id, c]))
  const cycleOf = (g: Group) => {
    const c = cycleById.get(g.cycleId)
    if (!c) throw new Error(`unknown cycle ${g.cycleId}`)
    return c
  }

  const groups: Group[] = GROUP_DEFS.map((d) => ({
    id: d.id, code: d.code, programId: d.programId, level: d.level, cycleId: d.cycleId, branchId: d.branchId,
    teacherId: d.teacherId, roomId: d.roomId, pattern: d.pattern, slot: d.slot, status: d.status,
    capacity: Math.min(50, ROOMS.find((r) => r.id === d.roomId)?.capacity ?? 25),
  }))
  const groupById = new Map(groups.map((g) => [g.id, g]))

  const students: Student[] = []
  const enrollments: Enrollment[] = []
  const drafts: DraftReceipt[] = []
  const members = new Map<string, string[]>()
  const ability = new Map<string, number>()
  const absenceRate = new Map<string, number>()
  const nameParts = new Map<string, { father: string; grandfather: string; family: string }>()
  const seqByYearBranch = new Map<string, number>()

  // ── Students ──────────────────────────────────────────────────────────────
  function newStudent(branchId: string, registeredAt: ISODate, siblingOf?: Student): Student {
    const gender = rng.chance(0.55) ? 'f' : 'm'
    const first = gender === 'f' ? rng.pick(FEMALE) : rng.pick(MALE)
    const parts = siblingOf
      ? (nameParts.get(siblingOf.id) ?? { father: rng.pick(MALE), grandfather: rng.pick(MALE), family: rng.pick(FAMILY) })
      : { father: rng.pick(MALE), grandfather: rng.pick(MALE), family: rng.pick(FAMILY) }
    const branch = BRANCHES.find((b) => b.id === branchId)
    const yy = registeredAt.slice(2, 4)
    const key = `${yy}-${branch?.code ?? 1}`
    const seq = (seqByYearBranch.get(key) ?? (yy === '25' ? 80 : 0)) + 1
    seqByYearBranch.set(key, seq)
    const minor = rng.chance(0.06)
    const age = minor ? rng.int(16, 17) : rng.int(18, 34)
    const birthDate = `${2026 - age}-${String(rng.int(1, 12)).padStart(2, '0')}-${String(rng.int(1, 28)).padStart(2, '0')}`
    const n = String(students.length + 1).padStart(3, '0')
    const s: Student = {
      id: `${key}-${String(seq).padStart(4, '0')}`,
      name: `${first} ${parts.father} ${parts.grandfather} ${parts.family}`,
      gender,
      birthDate,
      // Obviously fake patterns: national IDs contain «0000», phones start with 0900000
      nationalId: `${gender === 'm' ? 1 : 2}${birthDate.slice(0, 4)}0000${n}`,
      phone: `0900000${n}`,
      guardianPhone: minor ? `0900001${n}` : null,
      qualification: minor ? 'شهادة إعدادية' : rng.pick(QUALIFICATIONS),
      branchId,
      status: 'active',
      registeredAt,
      siblingOf: siblingOf?.id ?? null,
      note: null,
    }
    students.push(s)
    nameParts.set(s.id, parts)
    ability.set(s.id, 0.15 + rng.next() * 0.85)
    const r = rng.next()
    absenceRate.set(s.id, r < 0.02 ? 0.6 : r < 0.12 ? 0.22 : 0.05)
    return s
  }

  // ── Enrollments and payments ──────────────────────────────────────────────
  function enroll(
    s: Student,
    g: Group,
    createdAt: ISODate,
    opts: { newToProgram: boolean; payInFull: boolean; payer: Payer; sibling: boolean; discretionary: number | null; createdBy: string },
  ): Enrollment {
    const levelFee = effectiveValue(settings.levelFees[g.programId] ?? [], createdAt) ?? 0
    const q = quote({
      levelFee,
      registrationFee: opts.newToProgram ? (effectiveValue(settings.registrationFee, createdAt) ?? 0) : 0,
      payInFull: opts.payInFull,
      siblingPercent: opts.sibling ? (effectiveValue(settings.siblingPercent, createdAt) ?? null) : null,
      fullPaymentPercent: effectiveValue(settings.fullPaymentPercent, createdAt) ?? 0,
      discretionaryPercent: opts.discretionary,
      discretionaryMax: settings.discretionaryMax,
      firstInstallmentPercent: settings.firstInstallmentPercent,
      secondDueAfterDays: settings.secondDueAfterDays,
      today: createdAt,
      levelStart: cycleOf(g).start,
    })
    const e: Enrollment = {
      id: `e-${enrollments.length + 1}`,
      studentId: s.id,
      groupId: g.id,
      programId: g.programId,
      level: g.level,
      createdAt,
      createdBy: opts.createdBy,
      status: g.status === 'finished' ? 'completed' : 'active',
      payer: opts.payer,
      levelFee: q.levelFee,
      discount: q.discount,
      registrationFee: q.registrationFee,
      total: q.total,
      installments: q.installments,
    }
    enrollments.push(e)
    return e
  }

  const randomTime = (from = 16, to = 19) => `${String(rng.int(from, to)).padStart(2, '0')}:${String(rng.int(0, 59)).padStart(2, '0')}`

  function pay(e: Enrollment, amount: number, date: ISODate, time = randomTime()) {
    const transfer = e.payer.kind === 'sponsor' || rng.chance(0.12)
    drafts.push({
      key: `${date} ${time} ${drafts.length}`,
      date,
      time,
      enrollmentId: e.id,
      studentId: e.studentId,
      amount,
      method: transfer ? 'transfer' : 'cash',
      transferRef: transfer ? `TRX-${rng.int(100000, 999999)}` : null,
      receivedBy: 'u-dir',
      kind: 'payment',
      reversalOf: null,
      status: 'valid',
      cancelRequest: null,
      cancelledBy: null,
      reversedBy: null,
    })
  }

  // ── Build groups cycle by cycle ───────────────────────────────────────────
  const programsTaken = new Map<string, Set<string>>() // studentId → programIds
  for (const def of GROUP_DEFS) {
    const g = groupById.get(def.id)
    if (!g) continue
    const cycle = cycleOf(g)
    const list: Student[] = []

    if (def.from) {
      const prev = members.get(def.from) ?? []
      const continuing = prev
        .map((id) => students.find((s) => s.id === id))
        .filter((s): s is Student => !!s && (ability.get(s.id) ?? 0) > 0.3 && s.status === 'active')
      list.push(...continuing.slice(0, def.size))
    }
    while (list.length < def.size) {
      const last = list[list.length - 1]
      const registeredAt =
        g.cycleId === 'c1' ? '2025-10-04' : g.cycleId === 'c4' ? addDays(cycle.start, -rng.int(13, 18)) : addDays(cycle.start, -rng.int(0, 7))
      const sibling = last && !last.siblingOf && rng.chance(0.08) ? last : undefined
      list.push(newStudent(g.branchId, registeredAt, sibling))
    }
    members.set(g.id, list.map((s) => s.id))

    list.forEach((s, i) => {
      const taken = programsTaken.get(s.id) ?? new Set<string>()
      const newToProgram = !taken.has(g.programId) && g.level === 1
      taken.add(g.programId)
      programsTaken.set(s.id, taken)

      const continuing = !!def.from && (members.get(def.from) ?? []).includes(s.id)
      const createdAt =
        g.cycleId === 'c4'
          ? continuing ? addDays(TODAY, -rng.int(0, 5)) : maxIso(s.registeredAt, '2026-12-01')
          : continuing || g.cycleId === 'c1' ? addDays(cycle.start, -rng.int(1, 3)) : s.registeredAt
      const sponsor =
        (g.id === 'g-c3-11' && i < 3) || (g.id === 'g-c3-13' && i < 2) ? (g.id === 'g-c3-11' ? 'sp-1' : 'sp-2') : null
      const payer: Payer = sponsor ? { kind: 'sponsor', sponsorId: sponsor } : { kind: 'student' }
      const discretionary = g.id === 'g-c3-03' && i === 4 ? 20 : g.id === 'g-c3-09' && i === 6 ? 30 : null
      const payInFull = !!sponsor || rng.chance(0.15)
      const siblingActive = !!s.siblingOf && students.some((x) => x.id === s.siblingOf)
      const e = enroll(s, g, createdAt, {
        newToProgram,
        payInFull,
        payer,
        sibling: siblingActive,
        discretionary,
        createdBy: g.branchId === 'b2' ? 'u-rec2' : 'u-rec',
      })

      // payments
      const [first, second] = e.installments
      if (!first) return
      if (g.status === 'finished') {
        pay(e, first.amount, createdAt)
        const unpaid = g.id === 'g-c2-2' && (i === 2 || i === 9)
        if (second && !unpaid) pay(e, second.amount, addDays(second.dueDate, -rng.int(0, 4)))
      } else if (g.cycleId === 'c3') {
        pay(e, first.amount, createdAt)
        if (second) {
          const r = rng.next()
          if (r < 0.72) pay(e, second.amount, addDays(second.dueDate, -rng.int(0, 7)))
          else if (r < 0.8) pay(e, second.amount, TODAY, randomTime(16, 16))
          // else: unpaid → overdue since 5 December
        }
      } else if (g.cycleId === 'c4') {
        pay(e, first.amount, createdAt, createdAt === TODAY ? randomTime(16, 16) : randomTime())
      }
    })
  }

  // ── Stories: specific situations the director should see ──────────────────
  const byGroup = (gid: string) => (members.get(gid) ?? []).map((id) => students.find((s) => s.id === id)).filter((s): s is Student => !!s)
  const currentEnrollment = (sid: string, gid: string) => enrollments.find((e) => e.studentId === sid && e.groupId === gid)
  const dropReceiptsAfterFirst = (e: Enrollment) => {
    const mine = drafts.filter((d) => d.enrollmentId === e.id).sort((a, b) => a.key.localeCompare(b.key))
    mine.slice(1).forEach((d) => drafts.splice(drafts.indexOf(d), 1))
  }

  // The «student» role: owes the second installment, so grades stay hidden.
  const nextLevel = new Set(members.get('g-c4-04') ?? [])
  const demoStudent = [...byGroup('g-c3-07')]
    .reverse()
    .find((s) => !s.siblingOf && !nextLevel.has(s.id) && currentEnrollment(s.id, 'g-c3-07')?.payer.kind === 'student')
  if (!demoStudent) throw new Error('no demo student')
  const demoEnrollment = currentEnrollment(demoStudent.id, 'g-c3-07')
  if (demoEnrollment && demoEnrollment.installments.length === 1) {
    // make sure the demo student pays in installments
    const regFee = demoEnrollment.registrationFee
    const level = demoEnrollment.levelFee
    demoEnrollment.discount = null
    demoEnrollment.total = level + regFee
    demoEnrollment.installments = [
      { no: 1, amount: regFee + level / 2, dueDate: demoEnrollment.createdAt },
      { no: 2, amount: level / 2, dueDate: '2026-12-05' },
    ]
    drafts.filter((d) => d.enrollmentId === demoEnrollment.id).forEach((d) => (d.amount = regFee + level / 2))
  }
  if (demoEnrollment) dropReceiptsAfterFirst(demoEnrollment)
  absenceRate.set(demoStudent.id, 0.12)

  // Frozen and withdrawn (no refunds).
  const setStatus = (s: Student | undefined, gid: string, status: Student['status'], es: EnrollmentStatus, note: string) => {
    if (!s) return
    s.status = status
    s.note = note
    const e = currentEnrollment(s.id, gid)
    if (e) {
      e.status = es
      dropReceiptsAfterFirst(e)
    }
  }
  const g3 = byGroup('g-c3-03')
  const g11 = byGroup('g-c3-11')
  setStatus(g3[10], 'g-c3-03', 'frozen', 'frozen', 'جُمّد التسجيل من 1 ديسمبر بطلب من الطالب لظرف صحي.')
  setStatus(g11[12], 'g-c3-11', 'frozen', 'frozen', 'جُمّد التسجيل من 1 ديسمبر لسفر مؤقت.')
  setStatus(g3[14], 'g-c3-03', 'withdrawn', 'withdrawn', 'انسحب يوم 30 نوفمبر. لا يُعاد أي مبلغ.')
  setStatus(g11[15], 'g-c3-11', 'withdrawn', 'withdrawn', 'انسحبت يوم 30 نوفمبر. لا يُعاد أي مبلغ.')
  const moved = byGroup('g-c3-08')[3]
  if (moved) moved.note = 'نُقل من مجموعة حس-1-أ إلى حس-1-ب يوم 25 نوفمبر بموافقة المنسق الأكاديمي. لم يتغير المبلغ.'

  // Graduates of level 4 have completed their program.
  byGroup('g-c1-1').forEach((s) => (s.status = 'completed'))

  // Three registrations waiting for the director to receive the first payment (D-004).
  const pendingTargets: [string, ISODate][] = [['g-c4-07', '2026-12-05'], ['g-c4-08', TODAY], ['g-c4-09', TODAY]]
  for (const [gid, date] of pendingTargets) {
    const g = groupById.get(gid)
    if (!g) continue
    const s = newStudent(g.branchId, date)
    s.status = 'pending'
    members.get(gid)?.push(s.id)
    const e = enroll(s, g, date, {
      newToProgram: true, payInFull: false, payer: { kind: 'student' }, sibling: false, discretionary: null,
      createdBy: g.branchId === 'b2' ? 'u-rec2' : 'u-rec',
    })
    e.status = 'pending'
  }

  // ── Receipts: number them in time order, then add a reversal and a cancel request ──
  drafts.sort((a, b) => a.key.localeCompare(b.key))
  const receipts: Receipt[] = drafts.map((d, i) => {
    const { key: _key, ...rest } = d
    void _key
    return { ...rest, no: `26-${String(i + 1).padStart(5, '0')}` }
  })
  let nextNo = receipts.length + 1
  const newNo = () => `26-${String(nextNo++).padStart(5, '0')}`

  // A duplicate receipt issued by mistake on 2 Dec, cancelled with a reversal on 3 Dec.
  const original = receipts.find((r) => r.date === '2026-12-02' && r.method === 'cash')
  if (original) {
    const dup: Receipt = { ...original, no: newNo(), time: addMinutes(original.time, 3), status: 'cancelled', cancelledBy: 'u-dir',
      cancelRequest: { by: 'u-acc', reason: 'إيصال مكرر لنفس القسط — صدر مرتين بالخطأ.', at: '2026-12-03' } }
    const rev: Receipt = { ...dup, no: newNo(), date: '2026-12-03', time: '16:05', amount: -dup.amount, kind: 'reversal',
      reversalOf: dup.no, status: 'valid', cancelRequest: null, cancelledBy: null, reversedBy: 'u-dir' }
    dup.reversedBy = 'u-dir'
    receipts.push(dup, rev)
  }
  // A cancellation request from the accountant waiting for the director today.
  const toCancel = receipts.find((r) => r.date === TODAY && r.kind === 'payment' && r.method === 'cash')
  if (toCancel) {
    toCancel.status = 'cancel_requested'
    toCancel.cancelRequest = { by: 'u-acc', reason: 'كُتب الدافع باسم الطالب والصحيح أن والده هو من دفع.', at: TODAY }
  }

  // ── Sessions and attendance for the running cycle ─────────────────────────
  const sessions: Session[] = []
  const recordedToday: Record<string, string> = { 'g-c3-10': '16:12', 'g-c3-14': '16:20' }
  for (const g of groups.filter((x) => x.status === 'running' && x.pattern && x.slot)) {
    const days = PATTERN_DAYS[g.pattern ?? 'A']
    const ids = members.get(g.id) ?? []
    for (let d = cycleOf(g).start; d <= TODAY; d = addDays(d, 1)) {
      if (!days.includes(weekday(d))) continue
      const isToday = d === TODAY
      const recordedAt = isToday ? (recordedToday[g.id] ?? null) : randomTime(g.slot === 1 ? 16 : 18, g.slot === 1 ? 16 : 18)
      const marks: Session['marks'] = {}
      if (recordedAt) {
        for (const sid of ids) {
          const e = currentEnrollment(sid, g.id)
          if (!e || (e.status !== 'active' && d >= '2026-12-01')) continue
          const rate = absenceRate.get(sid) ?? 0.05
          const r = rng.next()
          const mark: AttendanceMark = r < rate ? 'absent' : r < rate + 0.04 ? 'late' : r < rate + 0.055 ? 'excused' : 'present'
          if (mark !== 'present') marks[sid] = mark
        }
      }
      sessions.push({
        id: `s-${g.id}-${d}`, groupId: g.id, date: d, slot: g.slot ?? 1, recordedAt, recordedBy: recordedAt ? g.teacherId : null,
        marks, editedAfterDay: null,
      })
    }
  }

  // ── Grade sheets ──────────────────────────────────────────────────────────
  const weightsOf = (programId: string): Weights => settings.weightsByProgram[programId] ?? settings.weights
  const score = (sid: string, max: number) =>
    Math.max(0, Math.min(max, Math.round((0.3 + 0.7 * (ability.get(sid) ?? 0.5)) * max + (rng.next() - 0.5) * max * 0.2)))
  const gradeSheets: GradeSheet[] = []
  const sheetPlan: Record<string, { status: GradeSheet['status']; submittedAt: ISODate | null; approvedAt: ISODate | null }> = {
    'g-c1-1': { status: 'approved', submittedAt: '2026-10-24', approvedAt: '2026-10-26' },
    'g-c2-1': { status: 'approved', submittedAt: '2026-11-21', approvedAt: '2026-11-23' },
    'g-c2-2': { status: 'approved', submittedAt: '2026-11-21', approvedAt: '2026-11-23' },
    'g-c2-3': { status: 'approved', submittedAt: '2026-11-22', approvedAt: '2026-11-24' },
    'g-c2-4': { status: 'approved', submittedAt: '2026-11-21', approvedAt: '2026-11-23' },
    'g-c2-5': { status: 'submitted', submittedAt: '2026-11-22', approvedAt: null },
    'g-c2-6': { status: 'approved', submittedAt: '2026-11-22', approvedAt: '2026-11-25' },
  }
  const midtermDone = new Set(['g-c3-01', 'g-c3-02', 'g-c3-03', 'g-c3-04', 'g-c3-06', 'g-c3-07', 'g-c3-08', 'g-c3-11'])
  for (const g of groups) {
    if (g.status === 'open' || g.status === 'postponed') continue
    const w = weightsOf(g.programId)
    const plan = sheetPlan[g.id] ?? { status: 'draft' as const, submittedAt: null, approvedAt: null }
    const rows: GradeRow[] = (members.get(g.id) ?? [])
      .filter((sid) => {
        const st = currentEnrollment(sid, g.id)?.status
        return st === 'active' || st === 'completed'
      })
      .map((sid, i) => {
        if (g.status === 'finished') {
          return {
            studentId: sid,
            midterm: score(sid, w.midterm),
            final: score(sid, w.final),
            coursework: score(sid, w.coursework),
            attendancePercent: Math.round(100 - (absenceRate.get(sid) ?? 0.05) * 100 - rng.int(0, 6)),
          }
        }
        const hasMid = midtermDone.has(g.id) && !(g.id === 'g-c3-07' && i >= 15)
        return { studentId: sid, midterm: hasMid ? score(sid, w.midterm) : null, final: null, coursework: null }
      })
    gradeSheets.push({
      id: `gs-${g.id}`, groupId: g.id, status: plan.status, rows,
      submittedAt: plan.submittedAt, approvedAt: plan.approvedAt, approvedBy: plan.approvedAt ? 'u-dir' : null, edits: [],
    })
  }

  // ── Certificates: passed, approved, fully paid ────────────────────────────
  const certificates: Certificate[] = []
  // A cancelled receipt still counts: its reversal entry is what cancels it.
  const paidOf = (eid: string) => receipts.filter((r) => r.enrollmentId === eid).reduce((s, r) => s + r.amount, 0)
  let certNo = 0
  for (const sheet of gradeSheets) {
    if (sheet.status !== 'approved' || sheet.groupId === 'g-c2-6' || !sheet.approvedAt) continue
    const g = groupById.get(sheet.groupId)
    if (!g) continue
    for (const row of sheet.rows) {
      const total = rowTotal(row)
      if (total === null) continue
      const { label, passed } = gradeLabel(total, settings.bands, settings.passMark)
      const e = currentEnrollment(row.studentId, g.id)
      if (!passed || !e || paidOf(e.id) < e.total) continue
      certificates.push({
        serial: `C-26-${String(++certNo).padStart(4, '0')}`,
        studentId: row.studentId, programId: g.programId, level: g.level, groupId: g.id, total, label,
        issuedAt: addDays(sheet.approvedAt, 2), status: 'valid', revokeReason: null,
      })
    }
  }
  const wrong = certificates[2]
  if (wrong) {
    wrong.status = 'revoked'
    wrong.revokeReason = 'طُبعت بتقدير خاطئ، وأُعيد إصدارها برقم جديد.'
    certificates.push({ ...wrong, serial: `C-26-${String(certNo + 1).padStart(4, '0')}`, issuedAt: '2026-10-29', status: 'valid', revokeReason: null })
  }

  return {
    store: {
      branches: BRANCHES, rooms: ROOMS, programs: PROGRAMS, cycles: CYCLES, staff: STAFF, sponsors: SPONSORS,
      groups, students, enrollments, receipts, sessions, gradeSheets, certificates, settings, audit: [],
    },
    demoStudentId: demoStudent.id,
  }
}

function maxIso(a: ISODate, b: ISODate) {
  return a > b ? a : b
}

function addMinutes(hhmm: string, minutes: number) {
  const [h = 0, m = 0] = hhmm.split(':').map(Number)
  const t = h * 60 + m + minutes
  return `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`
}
