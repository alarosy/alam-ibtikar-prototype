import type { Branch, Cycle, DayPattern, GroupStatus, Program, Room, SettingsState, Slot, Sponsor, Staff } from '../data/types'

/** Branch names are placeholders until the director confirms them (D-013). */
export const BRANCHES: Branch[] = [
  { id: 'b1', code: 1, name: 'الفرع الرئيسي' },
  { id: 'b2', code: 2, name: 'الفرع الثاني' },
]

export const ROOMS: Room[] = [
  ...[1, 2, 3, 4, 5, 6].map((n) => ({ id: `r${n}`, branchId: 'b1', name: `قاعة ${n}`, capacity: 30, equipment: 'سبورة، جهاز عرض' })),
  { id: 'r7', branchId: 'b1', name: 'قاعة 7', capacity: 24, equipment: 'سبورة' },
  { id: 'r8', branchId: 'b1', name: 'قاعة 8', capacity: 24, equipment: 'سبورة' },
  { id: 'r9', branchId: 'b1', name: 'معمل الحاسوب 1', capacity: 20, equipment: '20 حاسوباً، جهاز عرض' },
  { id: 'r10', branchId: 'b1', name: 'معمل الحاسوب 2', capacity: 20, equipment: '20 حاسوباً، جهاز عرض' },
  ...[1, 2, 3, 4].map((n) => ({ id: `r${10 + n}`, branchId: 'b2', name: `قاعة ${n}`, capacity: 25, equipment: 'سبورة، جهاز عرض' })),
  { id: 'r15', branchId: 'b2', name: 'معمل الحاسوب', capacity: 18, equipment: '18 حاسوباً' },
  { id: 'r16', branchId: 'b2', name: 'معمل التمريض', capacity: 20, equipment: 'أسرّة تدريب، دمى تمريض' },
]

/** Names and prices are placeholders (⚠ in REQUIREMENTS §2). */
export const PROGRAMS: Program[] = [
  { id: 'p1', name: 'السكرتارية وإدارة المكاتب', short: 'سك', department: 'إداري' },
  { id: 'p2', name: 'المحاسبة المالية', short: 'مح', department: 'مالي' },
  { id: 'p3', name: 'تطبيقات الحاسوب المكتبية', short: 'حس', department: 'تقني' },
  { id: 'p4', name: 'البرمجة وتصميم المواقع', short: 'بر', department: 'تقني' },
  { id: 'p5', name: 'التمريض المساعد', short: 'تم', department: 'طبي' },
  { id: 'p6', name: 'السجلات الطبية', short: 'سج', department: 'طبي' },
]

/** Autumn 2026: four 4-week cycles, one level each. c3 is running «now». */
export const CYCLES: Cycle[] = [
  { id: 'c1', start: '2026-09-26', end: '2026-10-22' },
  { id: 'c2', start: '2026-10-24', end: '2026-11-19' },
  { id: 'c3', start: '2026-11-21', end: '2026-12-17' },
  { id: 'c4', start: '2026-12-19', end: '2027-01-14' },
]

/** Invented people. The director's real name is never used (D-012). */
export const STAFF: Staff[] = [
  { id: 'u-dir', name: 'عبدالرحمن الطاهر', title: 'مدير المعهد', role: 'director', phone: '0900000901', branchId: 'b1' },
  { id: 'u-rec', name: 'سعاد البشير', title: 'موظفة الاستقبال', role: 'reception', phone: '0900000902', branchId: 'b1' },
  { id: 'u-rec2', name: 'مروة الناجي', title: 'موظفة الاستقبال', role: 'reception', phone: '0900000903', branchId: 'b2' },
  { id: 'u-acc', name: 'ناصر الحداد', title: 'المحاسب', role: 'accountant', phone: '0900000904', branchId: 'b1' },
  ...(
    [
      ['t-01', 'هدى الشريف', 'تقنية المعلومات', 'b1'],
      ['t-02', 'أنس الحكيم', 'تقنية المعلومات', 'b1'],
      ['t-03', 'نجلاء الصافي', 'إدارة مكتبية', 'b1'],
      ['t-04', 'سمية الزين', 'إدارة مكتبية', 'b1'],
      ['t-05', 'عادل الفقيه', 'محاسبة', 'b1'],
      ['t-06', 'منى الرشيد', 'محاسبة', 'b1'],
      ['t-07', 'أيمن الساحلي', 'برمجة', 'b1'],
      ['t-08', 'بلال النوري', 'برمجة', 'b2'],
      ['t-09', 'آمنة الكريمي', 'تمريض', 'b2'],
      ['t-10', 'ريم الجزيري', 'تمريض', 'b2'],
      ['t-11', 'حنان البدوي', 'سجلات طبية', 'b2'],
      ['t-12', 'عبير القاضي', 'إدارة مكتبية', 'b2'],
      ['t-13', 'سالم العطار', 'محاسبة', 'b2'],
      ['t-14', 'خالد الصباغ', 'تقنية المعلومات', 'b2'],
    ] as const
  ).map(([id, name, specialty, branchId], i) => ({
    id,
    name,
    title: 'مدرّس',
    role: 'teacher' as const,
    specialty,
    branchId,
    phone: `09000009${String(10 + i).padStart(2, '0')}`,
  })),
]

export const SPONSORS: Sponsor[] = [
  { id: 'sp-1', name: 'شركة نخيل الجنوب للخدمات' },
  { id: 'sp-2', name: 'جمعية الأمل الخيرية' },
]

/** Who each prototype role is logged in as. */
export const DEMO_USERS: Record<'director' | 'reception' | 'accountant' | 'teacher', string> = {
  director: 'u-dir',
  reception: 'u-rec',
  accountant: 'u-acc',
  teacher: 't-01',
}

export interface GroupDef {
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
  status: GroupStatus
  size: number
  /** students continue from this group of the previous cycle */
  from?: string
}

const g = (
  id: string, code: string, programId: string, level: number, cycleId: string, branchId: string,
  teacherId: string, roomId: string | null, pattern: DayPattern | null, slot: Slot | null,
  status: GroupStatus, size: number, from?: string,
): GroupDef => ({ id, code, programId, level, cycleId, branchId, teacherId, roomId, pattern, slot, status, size, ...(from ? { from } : {}) })

export const GROUP_DEFS: GroupDef[] = [
  // c1 — finished (graduates of level 4)
  g('g-c1-1', 'مح-4-و', 'p2', 4, 'c1', 'b1', 't-05', 'r3', 'A', 1, 'finished', 8),
  // c2 — finished
  g('g-c2-1', 'سك-2-هـ', 'p1', 2, 'c2', 'b1', 't-03', 'r1', 'A', 1, 'finished', 13),
  g('g-c2-2', 'مح-1-هـ', 'p2', 1, 'c2', 'b1', 't-05', 'r3', 'A', 1, 'finished', 18),
  g('g-c2-3', 'مح-2-هـ', 'p2', 2, 'c2', 'b1', 't-06', 'r3', 'B', 2, 'finished', 12),
  g('g-c2-4', 'حس-1-هـ', 'p3', 1, 'c2', 'b1', 't-01', 'r9', 'B', 1, 'finished', 19),
  g('g-c2-5', 'بر-1-هـ', 'p4', 1, 'c2', 'b1', 't-07', 'r10', 'A', 2, 'finished', 14),
  g('g-c2-6', 'تم-1-هـ', 'p5', 1, 'c2', 'b2', 't-09', 'r16', 'A', 1, 'finished', 15),
  // c3 — running now
  g('g-c3-01', 'سك-1-أ', 'p1', 1, 'c3', 'b1', 't-03', 'r1', 'A', 1, 'running', 16),
  g('g-c3-02', 'سك-3-أ', 'p1', 3, 'c3', 'b1', 't-04', 'r2', 'B', 1, 'running', 12, 'g-c2-1'),
  g('g-c3-03', 'مح-1-أ', 'p2', 1, 'c3', 'b1', 't-05', 'r3', 'A', 1, 'running', 20),
  g('g-c3-04', 'مح-2-أ', 'p2', 2, 'c3', 'b1', 't-06', 'r3', 'B', 2, 'running', 16, 'g-c2-2'),
  g('g-c3-05', 'مح-3-أ', 'p2', 3, 'c3', 'b1', 't-05', 'r4', 'A', 2, 'running', 11, 'g-c2-3'),
  g('g-c3-06', 'حس-1-أ', 'p3', 1, 'c3', 'b1', 't-02', 'r9', 'A', 1, 'running', 18),
  g('g-c3-07', 'حس-2-أ', 'p3', 2, 'c3', 'b1', 't-01', 'r9', 'B', 1, 'running', 18, 'g-c2-4'),
  g('g-c3-08', 'حس-1-ب', 'p3', 1, 'c3', 'b1', 't-01', 'r10', 'B', 2, 'running', 14),
  g('g-c3-09', 'بر-1-أ', 'p4', 1, 'c3', 'b1', 't-07', 'r10', 'A', 2, 'running', 15),
  g('g-c3-10', 'بر-2-أ', 'p4', 2, 'c3', 'b2', 't-08', 'r15', 'B', 1, 'running', 12, 'g-c2-5'),
  g('g-c3-11', 'تم-1-أ', 'p5', 1, 'c3', 'b2', 't-09', 'r16', 'A', 1, 'running', 17),
  g('g-c3-12', 'تم-2-أ', 'p5', 2, 'c3', 'b2', 't-10', 'r16', 'B', 2, 'running', 13, 'g-c2-6'),
  g('g-c3-13', 'سج-1-أ', 'p6', 1, 'c3', 'b2', 't-11', 'r11', 'A', 2, 'running', 12),
  g('g-c3-14', 'سك-1-ب', 'p1', 1, 'c3', 'b2', 't-12', 'r12', 'B', 1, 'running', 11),
  g('g-c3-15', 'سج-3-أ', 'p6', 3, 'c3', 'b2', 't-11', null, null, null, 'postponed', 7),
  // c4 — open for registration, starts 19 December
  g('g-c4-01', 'سك-2-أ', 'p1', 2, 'c4', 'b1', 't-03', 'r1', 'A', 1, 'open', 6, 'g-c3-01'),
  g('g-c4-02', 'مح-2-ب', 'p2', 2, 'c4', 'b1', 't-05', 'r3', 'A', 1, 'open', 9, 'g-c3-03'),
  g('g-c4-03', 'حس-2-ب', 'p3', 2, 'c4', 'b1', 't-02', 'r9', 'A', 1, 'open', 20, 'g-c3-06'),
  g('g-c4-04', 'حس-3-أ', 'p3', 3, 'c4', 'b1', 't-01', 'r9', 'B', 1, 'open', 5, 'g-c3-07'),
  g('g-c4-05', 'بر-2-ب', 'p4', 2, 'c4', 'b1', 't-07', 'r10', 'A', 2, 'open', 4, 'g-c3-09'),
  g('g-c4-06', 'تم-2-ب', 'p5', 2, 'c4', 'b2', 't-09', 'r16', 'A', 1, 'open', 8, 'g-c3-11'),
  g('g-c4-07', 'سك-1-ج', 'p1', 1, 'c4', 'b1', 't-04', 'r2', 'A', 2, 'open', 4),
  g('g-c4-08', 'مح-1-ب', 'p2', 1, 'c4', 'b1', 't-06', 'r4', 'B', 1, 'open', 7),
  g('g-c4-09', 'تم-1-ب', 'p5', 1, 'c4', 'b2', 't-10', 'r16', 'B', 1, 'open', 6),
  g('g-c4-10', 'سج-1-ب', 'p6', 1, 'c4', 'b2', 't-11', null, null, null, 'open', 3),
  g('g-c4-11', 'حس-1-ج', 'p3', 1, 'c4', 'b1', 't-02', null, null, null, 'open', 2),
  g('g-c4-12', 'بر-1-ب', 'p4', 1, 'c4', 'b1', 't-08', 'r10', 'B', 2, 'open', 5),
]

/** ⚠ values are placeholders to confirm with the director; all editable in Settings. */
export function initialSettings(): SettingsState {
  const since = '2026-01-01'
  return {
    levelFees: {
      p1: [{ value: 250_000, effectiveFrom: since }],
      p2: [{ value: 300_000, effectiveFrom: since }],
      p3: [{ value: 250_000, effectiveFrom: since }],
      p4: [
        { value: 320_000, effectiveFrom: since },
        { value: 350_000, effectiveFrom: '2026-11-15' },
      ],
      p5: [{ value: 350_000, effectiveFrom: since }],
      p6: [{ value: 300_000, effectiveFrom: since }],
    },
    registrationFee: [{ value: 50_000, effectiveFrom: since }],
    siblingPercent: [{ value: 10, effectiveFrom: since }],
    fullPaymentPercent: [{ value: 5, effectiveFrom: since }],
    discretionaryMax: 50,
    firstInstallmentPercent: 50,
    secondDueAfterDays: 14,
    weights: { midterm: 30, final: 50, coursework: 20 },
    weightsByProgram: { p4: { midterm: 20, final: 40, coursework: 40 } },
    bands: [
      { label: 'ممتاز', min: 85 },
      { label: 'جيد جداً', min: 75 },
      { label: 'جيد', min: 65 },
      { label: 'مقبول', min: 50 },
    ],
    passMark: 50,
    sessionRate: [
      { value: 25_000, effectiveFrom: since },
      { value: 30_000, effectiveFrom: '2026-09-01' },
    ],
    absenceAlertPercent: 50,
    minGroupSize: 10,
    paymentReceivers: ['u-dir'],
  }
}
