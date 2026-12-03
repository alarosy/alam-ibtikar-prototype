import type { ISODate } from './dates'
import type { Dirhams } from './money'
import type { Installment } from './pricing'

export interface Balance {
  paid: Dirhams
  remaining: Dirhams
  /** Amount whose due date has passed and is still unpaid. Blocks exams and certificates. */
  overdue: Dirhams
  fullyPaid: boolean
  nextDue: { amount: Dirhams; dueDate: ISODate } | null
}

/**
 * @param payments signed amounts: receipts are positive, reversal entries negative.
 * An installment due today is not late until the day is over.
 */
export function balance(args: { total: Dirhams; installments: Installment[]; payments: Dirhams[]; today: ISODate }): Balance {
  const paid = args.payments.reduce((s, p) => s + p, 0)
  const remaining = Math.max(0, args.total - paid)
  const dueBeforeToday = args.installments.filter((i) => i.dueDate < args.today).reduce((s, i) => s + i.amount, 0)
  const overdue = Math.max(0, dueBeforeToday - paid)

  let nextDue: Balance['nextDue'] = null
  let covered = paid
  for (const inst of [...args.installments].sort((a, b) => a.no - b.no)) {
    if (covered >= inst.amount) {
      covered -= inst.amount
      continue
    }
    nextDue = { amount: inst.amount - covered, dueDate: inst.dueDate }
    break
  }

  return { paid, remaining, overdue, fullyPaid: remaining === 0, nextDue }
}
