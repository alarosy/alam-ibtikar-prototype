import { describe, expect, it } from 'vitest'
import { balance } from './balance'

const installments = [
  { no: 1, amount: 200_000, dueDate: '2026-11-21' },
  { no: 2, amount: 150_000, dueDate: '2026-12-05' },
]

describe('balance', () => {
  it('is not overdue before the second installment is due', () => {
    const b = balance({ total: 350_000, installments, payments: [200_000], today: '2026-12-04' })
    expect(b).toMatchObject({ paid: 200_000, remaining: 150_000, overdue: 0, fullyPaid: false })
    expect(b.nextDue).toEqual({ amount: 150_000, dueDate: '2026-12-05' })
  })

  it('is overdue by the unpaid amount once the due date has passed', () => {
    const b = balance({ total: 350_000, installments, payments: [200_000], today: '2026-12-06' })
    expect(b.overdue).toBe(150_000)
  })

  it('is overdue on the due date itself only after the day ends — due today is not late', () => {
    const b = balance({ total: 350_000, installments, payments: [200_000], today: '2026-12-05' })
    expect(b.overdue).toBe(0)
  })

  it('counts a partial payment', () => {
    const b = balance({ total: 350_000, installments, payments: [200_000, 100_000], today: '2026-12-06' })
    expect(b.overdue).toBe(50_000)
    expect(b.remaining).toBe(50_000)
  })

  it('a reversal entry (negative payment) brings the debt back', () => {
    const b = balance({ total: 350_000, installments, payments: [200_000, 150_000, -150_000], today: '2026-12-06' })
    expect(b.paid).toBe(200_000)
    expect(b.overdue).toBe(150_000)
  })

  it('is fully paid when everything is in', () => {
    const b = balance({ total: 350_000, installments, payments: [350_000], today: '2026-12-06' })
    expect(b).toMatchObject({ remaining: 0, overdue: 0, fullyPaid: true, nextDue: null })
  })
})
