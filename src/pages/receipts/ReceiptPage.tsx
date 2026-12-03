import { Link } from 'react-router'
import { ArrowRight, Printer, Scissors } from 'lucide-react'
import { formatDateShort, formatTime } from '../../data/logic/dates'
import { amountInWords } from '../../data/logic/money'
import type { ReceiptView } from '../../data/views'
import { METHOD_LABEL, ReceiptStatusBadge } from '../../components/labels'
import { DemoWatermark, PrintSheet } from '../../components/layout/PrintSheet'
import { LogoMark } from '../../components/layout/Logo'
import { Button } from '../../components/ui/Button'
import { Notice } from '../../components/ui/Card'
import { Ltr, Money } from '../../components/ui/Misc'

export interface ReceiptPageProps {
  view: ReceiptView
  backTo: string
}

/** A4 portrait holding two A5 copies: the original for the payer, the copy for the institute. */
export function ReceiptPage({ view, backTo }: ReceiptPageProps) {
  const r = view.receipt
  return (
    <div className="page-receipt">
      <div className="no-print mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link to={backTo} className="mb-1 inline-flex items-center gap-1 font-medium text-primary-700 hover:underline">
            <ArrowRight size={18} aria-hidden /> رجوع
          </Link>
          <h1 className="flex flex-wrap items-center gap-2 text-2xl">
            {r.kind === 'reversal' ? 'قيد عكسي' : 'إيصال'} رقم <Ltr>{r.no}</Ltr>
            <ReceiptStatusBadge status={r.status} kind={r.kind} />
          </h1>
          <p className="text-ink-700">يُطبع على ورقة A4 عادية: النصف الأعلى للدافع، والأسفل يحتفظ به المعهد.</p>
        </div>
        <Button onClick={() => window.print()} icon={<Printer size={20} aria-hidden />}>طباعة</Button>
      </div>
      {r.status === 'cancel_requested' && r.cancelRequest && (
        <div className="no-print mb-5">
          <Notice tone="warning" title="يوجد طلب إلغاء لهذا الإيصال بانتظار المدير">السبب: {r.cancelRequest.reason}</Notice>
        </div>
      )}

      <PrintSheet widthMm={210} heightMm={297}>
        <ReceiptHalf view={view} copy="الأصل — للدافع" />
        <ReceiptHalf view={view} copy="صورة — للمعهد" />
        <div className="absolute inset-x-0 top-[148.5mm] border-t border-dashed border-black/40" aria-hidden>
          <Scissors size={14} className="absolute -top-[7px] right-[8mm] bg-white text-black/50" />
        </div>
      </PrintSheet>
    </div>
  )
}

function ReceiptHalf({ view, copy }: { view: ReceiptView; copy: string }) {
  const r = view.receipt
  const reversal = r.kind === 'reversal'
  const line = 'border-b border-dotted border-black/50'
  return (
    <section className="relative flex h-[148.5mm] flex-col overflow-hidden px-[12mm] py-[9mm] text-[10.5pt] leading-[1.6]">
      <DemoWatermark />
      <header className="flex items-start justify-between border-b-2 border-black pb-[3mm]">
        <div className="flex items-center gap-[3mm]">
          <LogoMark size={48} />
          <div>
            <p className="text-[15pt] font-bold leading-tight">معهد عالم الابتكار</p>
            <p className="text-[9pt]">للعلوم الإدارية والمالية والتقنية والطبية · {view.branchName} — سبها</p>
          </div>
        </div>
        <div className="text-left">
          <p className="rounded border-2 border-black px-[3mm] text-[13pt] font-bold">{reversal ? 'قيد عكسي' : 'إيصال استلام'}</p>
          <p className="mt-[1mm] text-center text-[8.5pt]">{copy}</p>
        </div>
      </header>

      <div className="mt-[4mm] flex justify-between">
        <p>رقم: <strong className="text-[12pt]"><Ltr>{r.no}</Ltr></strong></p>
        <p>التاريخ: <Ltr>{formatDateShort(r.date)}</Ltr> — {formatTime(r.time)}</p>
      </div>

      {reversal ? (
        <div className="mt-[3mm] space-y-[2mm]">
          <p>إلغاء الإيصال رقم <strong><Ltr>{view.original?.no ?? r.reversalOf ?? ''}</Ltr></strong> بتاريخ <Ltr>{view.original ? formatDateShort(view.original.date) : ''}</Ltr>.</p>
          <p>السبب: {view.original?.cancelRequest?.reason ?? '—'}</p>
          <p>المبلغ المعكوس: <strong><Money value={r.amount} /></strong></p>
          <p>الطالب: {view.studentName} (<Ltr>{view.studentId}</Ltr>)</p>
        </div>
      ) : (
        <div className="mt-[3mm] space-y-[2.2mm]">
          <p className={line}>استلمنا من: <strong>{view.payerName}</strong></p>
          {view.payerName !== view.studentName && (
            <p className={line}>عن الطالب: {view.studentName} — رقم القيد <Ltr>{view.studentId}</Ltr></p>
          )}
          {view.payerName === view.studentName && <p className={line}>رقم القيد: <Ltr>{view.studentId}</Ltr></p>}
          <div className="flex items-center gap-[3mm]">
            <span>مبلغاً وقدره:</span>
            <span className="rounded border-2 border-black px-[3mm] py-[0.5mm] text-[14pt] font-bold"><Money value={r.amount} /></span>
          </div>
          <p className={line}>فقط {amountInWords(r.amount)} لا غير.</p>
          <p className={line}>وذلك عن: {view.purpose}</p>
          <div className="flex justify-between">
            <p>طريقة الدفع: {METHOD_LABEL[r.method]}{r.transferRef ? <> — مرجع <Ltr>{r.transferRef}</Ltr></> : null}</p>
            <p>المتبقي بعد هذه الدفعة: <strong><Money value={view.remainingAfter} /></strong></p>
          </div>
        </div>
      )}

      <footer className="mt-auto flex items-end justify-between pt-[3mm]">
        <div>
          <p>المستلم: <strong>{view.receiverName}</strong></p>
          <p className="mt-[5mm]">التوقيع: ............................</p>
        </div>
        <div className="grid size-[24mm] place-items-center rounded-full border border-dashed border-black/50 text-[8pt] text-black/50">الختم</div>
      </footer>

      {r.status === 'cancelled' && (
        <div className="pointer-events-none absolute inset-0 grid place-items-center" aria-hidden>
          <div className="rotate-[-12deg] rounded border-[1.2mm] border-red-700 px-[6mm] py-[1mm] text-center text-red-700">
            <p className="text-[26pt] font-bold leading-tight">ملغى</p>
            {view.reversal && <p className="text-[9pt] font-semibold">بقيد عكسي رقم {view.reversal.no}</p>}
          </div>
        </div>
      )}
    </section>
  )
}
