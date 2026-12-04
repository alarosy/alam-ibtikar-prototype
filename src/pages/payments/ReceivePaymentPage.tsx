import { useState } from 'react'
import { Link } from 'react-router'
import { ArrowRight, CheckCircle2, Printer } from 'lucide-react'
import { formatDateLong } from '../../data/logic/dates'
import { dinars, formatMoney } from '../../data/logic/money'
import type { PaymentMethod } from '../../data/types'
import type { PaymentContext, PaymentInput } from '../../data/views'
import { Button, ButtonLink } from '../../components/ui/Button'
import { Card, PageHeader } from '../../components/ui/Card'
import { ConfirmDialog } from '../../components/ui/Dialog'
import { Choice, Field } from '../../components/ui/Field'
import { Ltr, Money } from '../../components/ui/Misc'
import { InstallmentsTable } from '../students/InstallmentsTable'

export interface ReceivePaymentPageProps {
  ctx: PaymentContext
  onReceive: (input: PaymentInput) => { receiptNo: string }
}

export function ReceivePaymentPage({ ctx, onReceive }: ReceivePaymentPageProps) {
  const { view } = ctx
  const [amountText, setAmountText] = useState('')
  const [method, setMethod] = useState<PaymentMethod>('cash')
  const [ref, setRef] = useState('')
  const [confirm, setConfirm] = useState(false)
  const [tried, setTried] = useState(false)
  const [receiptNo, setReceiptNo] = useState<string | null>(null)

  const amount = amountText === '' ? ctx.suggested : dinars(Number(amountText))
  const amountError =
    amountText !== '' && (!/^\d+(\.\d{1,3})?$/.test(amountText) || amount <= 0)
      ? 'اكتب المبلغ بالأرقام، مثل 150 أو 112.500'
      : amount > view.balance.remaining
        ? `المبلغ أكبر من المتبقي (${formatMoney(view.balance.remaining)}).`
        : null
  const refError = method === 'transfer' && ref.trim().length < 3 ? 'اكتب رقم الحوالة أو مرجعها.' : null

  const back = (
    <Link to="/payments" className="mb-2 inline-flex items-center gap-1 font-medium text-leaf-700 hover:underline">
      <ArrowRight size={18} aria-hidden /> استلام الدفعات
    </Link>
  )

  if (receiptNo) {
    return (
      <Card className="text-center">
        <CheckCircle2 size={56} className="mx-auto text-success-700" aria-hidden />
        <h1 className="mt-3 text-2xl">تم استلام <Money value={amount} /></h1>
        <p className="mt-2 text-ink-700">الإيصال رقم <strong className="num">{receiptNo}</strong> باسم {view.payerName}.</p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <ButtonLink to={`/receipts/${receiptNo}`} icon={<Printer size={20} aria-hidden />}>طباعة الإيصال</ButtonLink>
          <ButtonLink to="/payments" variant="secondary">العودة إلى القائمة</ButtonLink>
        </div>
      </Card>
    )
  }

  return (
    <div>
      <PageHeader
        eyebrow="المالية" back={back} title="استلام دفعة" subtitle={<>{ctx.studentName} · <Ltr>{ctx.studentId}</Ltr></>} />
      <div className="grid gap-5 lg:grid-cols-[1fr_380px]">
        <Card className="space-y-5">
          <Field label="المبلغ المستلم (د.ل)" error={tried ? amountError : null} hint={<>المقترح: <Money value={ctx.suggested} /> · المتبقي كله: <Money value={view.balance.remaining} /></>}>
            {(a) => (
              <input {...a} className="field num max-w-56 text-lg" dir="ltr" inputMode="decimal" placeholder={formatMoney(ctx.suggested, { currency: false })}
                value={amountText} onChange={(e) => setAmountText(e.target.value.replace(/[^\d.]/g, ''))} />
            )}
          </Field>
          <Choice label="طريقة الدفع" value={method} onChange={setMethod} options={[{ value: 'cash', label: 'نقداً' }, { value: 'transfer', label: 'تحويل مصرفي' }]} />
          {method === 'transfer' && (
            <Field label="رقم الحوالة" error={tried ? refError : null}>
              {(a) => <input {...a} className="field num" dir="ltr" value={ref} onChange={(e) => setRef(e.target.value)} />}
            </Field>
          )}
          <p className="text-sm text-ink-700">يصدر الإيصال باسم: <strong>{view.payerName}</strong>.</p>
          <Button
            onClick={() => {
              setTried(true)
              if (!amountError && !refError) setConfirm(true)
            }}
          >
            استلام المبلغ وإصدار الإيصال
          </Button>
        </Card>
        <Card className="h-fit">
          <h2 className="text-lg">{view.program.name} — المستوى {view.enrollment.level}</h2>
          <p className="mb-4 text-sm text-ink-700">مجموعة {view.group.code} · بدأت {formatDateLong(view.cycle.start)}</p>
          <InstallmentsTable view={view} />
        </Card>
      </div>
      <ConfirmDialog
        open={confirm}
        title="تأكيد استلام المبلغ"
        confirmLabel="نعم، استلمت المبلغ"
        onClose={() => setConfirm(false)}
        onConfirm={() => {
          setConfirm(false)
          setReceiptNo(onReceive({ enrollmentId: view.enrollment.id, amount, method, transferRef: method === 'transfer' ? ref.trim() : null }).receiptNo)
        }}
      >
        <p>
          سيصدر إيصال باسم <strong>{view.payerName}</strong> بمبلغ <strong><Money value={amount} /></strong> ({method === 'cash' ? 'نقداً' : 'تحويل مصرفي'}).
        </p>
        <p>الإيصال لا يُحذف. إن حدث خطأ يُلغى بقيد عكسي بموافقتك مع ذكر السبب.</p>
      </ConfirmDialog>
    </div>
  )
}
