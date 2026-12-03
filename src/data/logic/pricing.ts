import { addDays, maxDate, type ISODate } from './dates'
import { percentOf, type Dirhams } from './money'

export type DiscountKind = 'sibling' | 'fullPayment' | 'discretionary'

export interface AppliedDiscount {
  kind: DiscountKind
  percent: number
  amount: Dirhams
}

export interface Installment {
  no: number
  amount: Dirhams
  dueDate: ISODate
}

export interface QuoteInput {
  levelFee: Dirhams
  /** 0 when the student already paid it for this program (D-003). */
  registrationFee: Dirhams
  payInFull: boolean
  /** null = not eligible */
  siblingPercent: number | null
  fullPaymentPercent: number
  /** granted by the director only; null = none */
  discretionaryPercent: number | null
  discretionaryMax: number
  firstInstallmentPercent: number
  secondDueAfterDays: number
  today: ISODate
  levelStart: ISODate
}

export interface Quote {
  levelFee: Dirhams
  discount: AppliedDiscount | null
  levelAfterDiscount: Dirhams
  registrationFee: Dirhams
  total: Dirhams
  installments: Installment[]
}

export const DISCOUNT_LABELS: Record<DiscountKind, string> = {
  sibling: 'خصم الإخوة',
  fullPayment: 'خصم الدفع الكامل',
  discretionary: 'خصم تقديري من المدير',
}

/**
 * Price of one level enrollment. Only the largest discount applies (D-005),
 * and it applies to the level fee only, never the registration fee (D-003).
 */
export function quote(input: QuoteInput): Quote {
  const { discretionaryPercent, discretionaryMax } = input
  if (discretionaryPercent !== null && (discretionaryPercent < 0 || discretionaryPercent > discretionaryMax)) {
    throw new RangeError(`Discretionary discount must be between 0 and ${discretionaryMax}%`)
  }

  const candidates: { kind: DiscountKind; percent: number }[] = []
  if (input.siblingPercent) candidates.push({ kind: 'sibling', percent: input.siblingPercent })
  if (input.payInFull && input.fullPaymentPercent) candidates.push({ kind: 'fullPayment', percent: input.fullPaymentPercent })
  if (discretionaryPercent) candidates.push({ kind: 'discretionary', percent: discretionaryPercent })

  const best = candidates.reduce<(typeof candidates)[number] | null>(
    (top, c) => (top === null || c.percent > top.percent ? c : top),
    null,
  )
  const discount = best ? { ...best, amount: percentOf(input.levelFee, best.percent) } : null
  const levelAfterDiscount = input.levelFee - (discount?.amount ?? 0)
  const total = levelAfterDiscount + input.registrationFee

  let installments: Installment[]
  if (input.payInFull) {
    installments = [{ no: 1, amount: total, dueDate: input.today }]
  } else {
    const first = input.registrationFee + percentOf(levelAfterDiscount, input.firstInstallmentPercent)
    const secondDue = maxDate(addDays(input.levelStart, input.secondDueAfterDays), input.today)
    installments = [
      { no: 1, amount: first, dueDate: input.today },
      { no: 2, amount: total - first, dueDate: secondDue },
    ]
  }

  return { levelFee: input.levelFee, discount, levelAfterDiscount, registrationFee: input.registrationFee, total, installments }
}
