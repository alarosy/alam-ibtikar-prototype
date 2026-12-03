import { Link } from 'react-router'
import { formatDateLong, formatDateShort } from '../../data/logic/dates'
import { DISCOUNT_LABELS } from '../../data/logic/pricing'
import type { EnrollmentView } from '../../data/views'
import { Badge } from '../../components/ui/Badge'
import { ReceiptStatusBadge } from '../../components/labels'
import { Ltr, Money } from '../../components/ui/Misc'

/** Payments cover installments in order; the earliest unpaid ones are the overdue ones. */
function installmentRows(view: EnrollmentView) {
  let paidLeft = view.balance.paid
  let overdueLeft = view.enrollment.status === 'active' ? view.balance.overdue : 0
  return view.enrollment.installments.map((i) => {
    const paidPart = Math.min(i.amount, Math.max(0, paidLeft))
    paidLeft -= i.amount
    const unpaid = i.amount - paidPart
    const late = unpaid > 0 && overdueLeft > 0
    if (late) overdueLeft -= unpaid
    return { ...i, paidPart, unpaid, late }
  })
}

/** Price snapshot, installments with their state, and the receipts paid so far. */
export function InstallmentsTable({ view, showReceipts = true }: { view: EnrollmentView; showReceipts?: boolean }) {
  const e = view.enrollment
  const rows = installmentRows(view)

  return (
    <div className="space-y-4">
      <dl className="space-y-1.5 text-ink-700">
        <div className="flex justify-between gap-3"><dt>رسوم المستوى (سعر يوم التسجيل)</dt><dd><Money value={e.levelFee} /></dd></div>
        {e.discount && (
          <div className="flex justify-between gap-3">
            <dt>{DISCOUNT_LABELS[e.discount.kind]} ({e.discount.percent}%)</dt>
            <dd><Money value={-e.discount.amount} className="text-success-700" /></dd>
          </div>
        )}
        {e.registrationFee > 0 && <div className="flex justify-between gap-3"><dt>رسوم التسجيل</dt><dd><Money value={e.registrationFee} /></dd></div>}
        <div className="flex justify-between gap-3 border-t border-soft pt-1.5 font-semibold text-ink-900"><dt>الإجمالي</dt><dd><Money value={e.total} /></dd></div>
      </dl>

      <ul className="space-y-2">
        {rows.map((i) => (
          <li key={i.no} className="flex flex-wrap items-center justify-between gap-2 rounded-control bg-bg px-3 py-2">
            <span>
              {rows.length === 1 ? 'المبلغ كاملاً' : i.no === 1 ? 'القسط الأول' : 'القسط الثاني'}
              <span className="block text-sm text-ink-700">يستحق {formatDateLong(i.dueDate)}</span>
            </span>
            <span className="flex items-center gap-2">
              <Money value={i.amount} className="font-semibold" />
              {i.unpaid === 0 ? (
                <Badge tone="success">مدفوع</Badge>
              ) : i.late ? (
                <Badge tone="danger">متأخر</Badge>
              ) : i.paidPart > 0 ? (
                <Badge tone="warning">مدفوع جزئياً</Badge>
              ) : (
                <Badge tone="neutral">غير مدفوع</Badge>
              )}
            </span>
          </li>
        ))}
      </ul>

      <div className="flex justify-between rounded-control border border-soft px-3 py-2 font-semibold">
        <span>المتبقي</span>
        <Money value={view.balance.remaining} className={view.balance.overdue > 0 ? 'text-danger-700' : ''} />
      </div>

      {showReceipts && view.receipts.length > 0 && (
        <div>
          <p className="mb-2 font-semibold">الإيصالات</p>
          <ul className="divide-y divide-soft text-sm">
            {view.receipts.map((r) => (
              <li key={r.no} className="flex flex-wrap items-center justify-between gap-2 py-2">
                <Link to={`/receipts/${r.no}`} className="inline-flex min-h-11 items-center font-medium text-primary-700 hover:underline">
                  <Ltr>{r.no}</Ltr>
                </Link>
                <span className="text-ink-700">{formatDateShort(r.date)}</span>
                <Money value={r.amount} />
                <ReceiptStatusBadge status={r.status} kind={r.kind} />
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}
