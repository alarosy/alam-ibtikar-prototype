import { describe, expect, it } from 'vitest'
import { dailySummary, type CashEntry } from './cashbox'

const e = (over: Partial<CashEntry>): CashEntry => ({
  no: 'x',
  date: '2026-12-06',
  amount: 100_000,
  method: 'cash',
  kind: 'payment',
  status: 'valid',
  ...over,
})

describe('dailySummary', () => {
  it('totals cash and transfers separately', () => {
    const s = dailySummary(
      [e({ amount: 200_000 }), e({ amount: 150_000 }), e({ amount: 300_000, method: 'transfer' })],
      '2026-12-06',
    )
    expect(s).toMatchObject({ cash: 350_000, transfer: 300_000, total: 650_000, paymentsCount: 3, reversalsTotal: 0 })
  })

  it('ignores other days', () => {
    const s = dailySummary([e({ date: '2026-12-05' }), e({})], '2026-12-06')
    expect(s.total).toBe(100_000)
  })

  it('subtracts a reversal on the day it is approved', () => {
    const s = dailySummary(
      [e({ amount: 200_000 }), e({ no: 'r', kind: 'reversal', amount: -200_000 })],
      '2026-12-06',
    )
    expect(s).toMatchObject({ cash: 0, total: 0, paymentsCount: 1, reversalsTotal: -200_000 })
  })

  it('a reversal approved later does not change the earlier day', () => {
    const entries = [
      e({ date: '2026-12-05', amount: 200_000, status: 'cancelled' }),
      e({ no: 'r', kind: 'reversal', amount: -200_000 }),
    ]
    expect(dailySummary(entries, '2026-12-05').total).toBe(200_000)
    expect(dailySummary(entries, '2026-12-06').total).toBe(-200_000)
  })

  it('a pending cancellation request changes nothing yet', () => {
    const s = dailySummary([e({ status: 'cancel_requested' })], '2026-12-06')
    expect(s.total).toBe(100_000)
    expect(s.pendingCancelCount).toBe(1)
  })
})
