import { describe, expect, it } from 'vitest'
import { balance } from '../data/logic/balance'
import { TODAY } from './clock'
import { buildStore } from './seed'

const { store, demoStudentId } = buildStore()

describe('mock data', () => {
  it('is identical on every run', () => {
    expect(JSON.stringify(buildStore().store)).toBe(JSON.stringify(store))
  })

  it('has a realistic size', () => {
    const active = store.students.filter((s) => s.status === 'active').length
    console.log({
      students: store.students.length,
      active,
      enrollments: store.enrollments.length,
      receipts: store.receipts.length,
      receiptsToday: store.receipts.filter((r) => r.date === TODAY).length,
      sessions: store.sessions.length,
      certificates: store.certificates.length,
    })
    expect(active).toBeGreaterThanOrEqual(150)
    expect(active).toBeLessThanOrEqual(300)
  })

  it('uses unique student ids, receipt numbers and certificate serials', () => {
    const unique = (xs: string[]) => new Set(xs).size === xs.length
    expect(unique(store.students.map((s) => s.id))).toBe(true)
    expect(unique(store.receipts.map((r) => r.no))).toBe(true)
    expect(unique(store.certificates.map((c) => c.serial))).toBe(true)
  })

  it('contains only obviously fake phone numbers and national ids', () => {
    for (const s of store.students) {
      expect(s.phone).toMatch(/^0900000\d{3}$/)
      expect(s.nationalId).toMatch(/^[12]\d{4}0000\d{3}$/)
    }
  })

  it('keeps every amount in integer dirhams and installments summing to the total', () => {
    for (const e of store.enrollments) {
      expect(e.installments.reduce((t, i) => t + i.amount, 0)).toBe(e.total)
      e.installments.forEach((i) => expect(Number.isInteger(i.amount)).toBe(true))
    }
    store.receipts.forEach((r) => expect(Number.isInteger(r.amount)).toBe(true))
  })

  it('never takes more money than an enrollment costs', () => {
    for (const e of store.enrollments) {
      const paid = store.receipts.filter((r) => r.enrollmentId === e.id).reduce((t, r) => t + r.amount, 0)
      expect(paid).toBeLessThanOrEqual(e.total)
    }
  })

  it('has the story cases the director should see', () => {
    const demo = store.enrollments.find((e) => e.studentId === demoStudentId && e.groupId === 'g-c3-07')
    expect(demo).toBeDefined()
    if (demo) {
      const paid = store.receipts.filter((r) => r.enrollmentId === demo.id).map((r) => r.amount)
      expect(balance({ total: demo.total, installments: demo.installments, payments: paid, today: TODAY }).overdue).toBeGreaterThan(0)
    }
    expect(store.enrollments.filter((e) => e.status === 'pending')).toHaveLength(3)
    expect(store.receipts.filter((r) => r.status === 'cancel_requested')).toHaveLength(1)
    expect(store.receipts.filter((r) => r.kind === 'reversal')).toHaveLength(1)
    expect(store.gradeSheets.filter((g) => g.status === 'submitted')).toHaveLength(1)
    expect(store.certificates.some((c) => c.status === 'revoked')).toBe(true)
    expect(store.students.filter((s) => s.status === 'frozen')).toHaveLength(2)
    expect(store.students.filter((s) => s.status === 'withdrawn')).toHaveLength(2)
    expect(store.enrollments.some((e) => e.discount?.kind === 'sibling')).toBe(true)
    expect(store.enrollments.some((e) => e.discount?.kind === 'discretionary')).toBe(true)
    expect(store.enrollments.some((e) => e.payer.kind === 'sponsor')).toBe(true)
  })

  it('records today only for sessions that already started', () => {
    const today = store.sessions.filter((s) => s.date === TODAY)
    expect(today.length).toBeGreaterThan(0)
    expect(today.filter((s) => s.recordedAt)).toHaveLength(2)
    expect(today.find((s) => s.groupId === 'g-c3-07')?.recordedAt).toBeNull()
  })
})
