import type { ISODate } from './dates'
import type { Dirhams } from './money'

export type PaymentMethod = 'cash' | 'transfer'
export type ReceiptStatus = 'valid' | 'cancel_requested' | 'cancelled'

export interface CashEntry {
  no: string
  date: ISODate
  /** signed: reversal entries are negative */
  amount: Dirhams
  method: PaymentMethod
  kind: 'payment' | 'reversal'
  status: ReceiptStatus
}

export interface DailySummary {
  cash: Dirhams
  transfer: Dirhams
  total: Dirhams
  paymentsCount: number
  reversalsTotal: Dirhams
  pendingCancelCount: number
}

/**
 * Collection for one day. A receipt is counted on the day it was issued, even if it is
 * cancelled later; the cancellation is its own negative entry on the day it was approved.
 */
export function dailySummary(entries: CashEntry[], date: ISODate): DailySummary {
  const day = entries.filter((e) => e.date === date)
  const sum = (xs: CashEntry[]) => xs.reduce((s, e) => s + e.amount, 0)
  const cash = sum(day.filter((e) => e.method === 'cash'))
  const transfer = sum(day.filter((e) => e.method === 'transfer'))
  return {
    cash,
    transfer,
    total: cash + transfer,
    paymentsCount: day.filter((e) => e.kind === 'payment').length,
    reversalsTotal: sum(day.filter((e) => e.kind === 'reversal')),
    pendingCancelCount: day.filter((e) => e.status === 'cancel_requested').length,
  }
}
