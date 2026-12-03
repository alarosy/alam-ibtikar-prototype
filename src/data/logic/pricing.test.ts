import { describe, expect, it } from 'vitest'
import { quote, type QuoteInput } from './pricing'

const base: QuoteInput = {
  levelFee: 300_000,
  registrationFee: 50_000,
  payInFull: false,
  siblingPercent: null,
  fullPaymentPercent: 5,
  discretionaryPercent: null,
  discretionaryMax: 50,
  firstInstallmentPercent: 50,
  secondDueAfterDays: 14,
  today: '2026-12-06',
  levelStart: '2026-12-19',
}

describe('quote — installments', () => {
  it('splits the level fee in two and adds the registration fee to the first', () => {
    const q = quote(base)
    expect(q.discount).toBeNull()
    expect(q.total).toBe(350_000)
    expect(q.installments).toEqual([
      { no: 1, amount: 200_000, dueDate: '2026-12-06' },
      { no: 2, amount: 150_000, dueDate: '2027-01-02' },
    ])
  })

  it('never discounts the registration fee', () => {
    const q = quote({ ...base, siblingPercent: 10 })
    expect(q.discount).toEqual({ kind: 'sibling', percent: 10, amount: 30_000 })
    expect(q.registrationFee).toBe(50_000)
    expect(q.total).toBe(320_000)
  })

  it('keeps dirhams exact when the half is not a whole dinar', () => {
    const q = quote({ ...base, levelFee: 250_000, siblingPercent: 10 })
    expect(q.levelAfterDiscount).toBe(225_000)
    expect(q.installments.map((i) => i.amount)).toEqual([162_500, 112_500])
  })

  it('installments always sum to the total', () => {
    for (const levelFee of [250_000, 333_333, 350_001]) {
      for (const pct of [null, 7, 10, 33]) {
        const q = quote({ ...base, levelFee, siblingPercent: pct })
        const sum = q.installments.reduce((s, i) => s + i.amount, 0)
        expect(sum).toBe(q.total)
        q.installments.forEach((i) => expect(Number.isInteger(i.amount)).toBe(true))
      }
    }
  })

  it('charges nothing for registration when the student already paid it for this program', () => {
    const q = quote({ ...base, registrationFee: 0 })
    expect(q.total).toBe(300_000)
    expect(q.installments[0]?.amount).toBe(150_000)
  })

  it('dates the second installment from today when registering after the level started', () => {
    const q = quote({ ...base, today: '2026-12-10', levelStart: '2026-11-21' })
    expect(q.installments[1]?.dueDate).toBe('2026-12-10')
  })
})

describe('quote — paying in full', () => {
  it('gives the full-payment discount and one installment due today', () => {
    const q = quote({ ...base, levelFee: 350_000, payInFull: true })
    expect(q.discount).toEqual({ kind: 'fullPayment', percent: 5, amount: 17_500 })
    expect(q.total).toBe(382_500)
    expect(q.installments).toEqual([{ no: 1, amount: 382_500, dueDate: '2026-12-06' }])
  })
})

describe('quote — only the largest discount applies', () => {
  it('sibling 10% beats full payment 5%', () => {
    const q = quote({ ...base, levelFee: 250_000, payInFull: true, siblingPercent: 10 })
    expect(q.discount?.kind).toBe('sibling')
    expect(q.total).toBe(275_000)
  })

  it('a discretionary 20% beats sibling 10%', () => {
    const q = quote({ ...base, siblingPercent: 10, discretionaryPercent: 20 })
    expect(q.discount).toEqual({ kind: 'discretionary', percent: 20, amount: 60_000 })
  })

  it('rejects a discretionary discount above the maximum', () => {
    expect(() => quote({ ...base, discretionaryPercent: 60 })).toThrow(RangeError)
  })

  it('ignores a zero discretionary discount', () => {
    expect(quote({ ...base, discretionaryPercent: 0 }).discount).toBeNull()
  })
})
