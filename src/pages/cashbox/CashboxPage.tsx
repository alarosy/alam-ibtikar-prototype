import { useState, type ReactNode } from 'react'
import { Link } from 'react-router'
import { ChevronLeft, ChevronRight, FileSignature, Info, Printer, Undo2 } from 'lucide-react'
import { addDays, formatDateLong, formatTime } from '../../data/logic/dates'
import type { CashboxView, CashRow } from '../../data/views'
import { METHOD_LABEL, ReceiptStatusBadge } from '../../components/labels'
import { Button } from '../../components/ui/Button'
import { Card, EmptyState, Notice, PageHeader } from '../../components/ui/Card'
import { ConfirmDialog } from '../../components/ui/Dialog'
import { Field } from '../../components/ui/Field'
import { Ltr, Money } from '../../components/ui/Misc'

export interface CashboxPageProps {
  view: CashboxView
  canRequestCancel: boolean
  canApproveCancel: boolean
  onDateChange: (date: string) => void
  onRequestCancel: (no: string, reason: string) => void
  onApprove: (no: string) => void
  onReject: (no: string) => void
}

type Pending = { kind: 'request' | 'approve' | 'reject' | 'close'; row?: CashRow } | null

export function CashboxPage({ view, canRequestCancel, canApproveCancel, onDateChange, onRequestCancel, onApprove, onReject }: CashboxPageProps) {
  const [dialog, setDialog] = useState<Pending>(null)
  const [reason, setReason] = useState('')
  const [tried, setTried] = useState(false)
  const [flash, setFlash] = useState<string | null>(null)
  const s = view.summary
  const isToday = view.date === view.today
  const reasonError = reason.trim().length < 5 ? 'اكتب سبب الإلغاء بوضوح (5 أحرف على الأقل).' : null

  const close = () => {
    setDialog(null)
    setReason('')
    setTried(false)
  }

  return (
    <div className="page-report">
      <PageHeader
        eyebrow="المالية"
        title="الصندوق"
        subtitle={`حصيلة ${isToday ? 'اليوم' : 'يوم'} ${formatDateLong(view.date)}`}
        action={
          canApproveCancel && (
            <Button className="no-print" icon={<Printer size={20} aria-hidden />} onClick={() => window.print()}>
              طباعة تقرير اليوم
            </Button>
          )
        }
      />

      <div className="no-print mb-5 flex flex-wrap items-center gap-2">
        <Button variant="secondary" size="md" onClick={() => onDateChange(addDays(view.date, -1))} icon={<ChevronRight size={20} aria-hidden />}>
          اليوم السابق
        </Button>
        <label htmlFor="cb-date" className="sr-only">التاريخ</label>
        <input id="cb-date" type="date" className="field w-auto" value={view.date} max={view.today} onChange={(e) => e.target.value && onDateChange(e.target.value)} />
        <Button variant="secondary" size="md" disabled={isToday} onClick={() => onDateChange(addDays(view.date, 1))} className="flex-row-reverse" icon={<ChevronLeft size={20} aria-hidden />}>
          اليوم التالي
        </Button>
      </div>

      {flash && (
        <div className="no-print mb-5">
          <Notice tone="success">{flash}</Notice>
        </div>
      )}

      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="نقداً" value={<Money value={s.cash} />} />
        <Stat label="تحويل مصرفي" value={<Money value={s.transfer} />} />
        <Stat label="الإجمالي" value={<Money value={s.total} />} strong />
        <Stat label="عدد الإيصالات" value={<span className="num">{s.paymentsCount}</span>} sub={s.reversalsTotal ? <>قيود عكسية: <Money value={s.reversalsTotal} /></> : undefined} />
      </div>

      <div className="no-print mb-5">
        {view.closeRequired ? (
          <Notice tone="warning" icon={<FileSignature size={20} aria-hidden />} title="إغلاق الصندوق بالتوقيع أصبح إلزامياً">
            <p>لأن صلاحية استلام الأموال مُنحت لغير المدير ({view.receiverNames.join('، ')})، يغلق كل مستلم صندوقه آخر اليوم ويوقّع على المبلغ.</p>
            <Button size="md" className="mt-3" onClick={() => setDialog({ kind: 'close' })}>إغلاق صندوق اليوم</Button>
          </Notice>
        ) : (
          <Notice tone="info" icon={<Info size={20} aria-hidden />}>
            المدير وحده يستلم المال الآن، فيكفي تقرير الحصيلة اليومي. يصبح إغلاق الصندوق بالتوقيع إلزامياً إن مُنحت صلاحية الاستلام لغيره.
          </Notice>
        )}
      </div>

      {view.pendingCancels.length > 0 && (canApproveCancel || canRequestCancel) && (
        <Card className="no-print mb-5 border-2 border-warning-700/30">
          <h2 className="mb-3 text-lg">{canApproveCancel ? 'طلبات إلغاء بانتظار موافقتك' : 'طلبات إلغاء أرسلتها'}</h2>
          <ul className="divide-y divide-soft">
            {view.pendingCancels.map((row) => (
              <li key={row.receipt.no} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <div className="min-w-0">
                  <p className="font-semibold">
                    إيصال <Ltr>{row.receipt.no}</Ltr> · {row.payerName} · <Money value={row.receipt.amount} />
                  </p>
                  <p className="text-sm text-ink-700">طلبه {row.requestedBy}: «{row.receipt.cancelRequest?.reason}»</p>
                </div>
                {canApproveCancel ? (
                  <div className="flex gap-2">
                    <Button size="md" variant="secondary" onClick={() => setDialog({ kind: 'reject', row })}>رفض</Button>
                    <Button size="md" variant="danger" onClick={() => setDialog({ kind: 'approve', row })}>اعتماد الإلغاء</Button>
                  </div>
                ) : (
                  <span className="text-sm text-ink-700">بانتظار المدير</span>
                )}
              </li>
            ))}
          </ul>
        </Card>
      )}

      <Card pad="none">
        <h2 className="p-4 text-lg sm:px-6">إيصالات {isToday ? 'اليوم' : 'اليوم المختار'}</h2>
        {view.rows.length === 0 ? (
          <div className="p-4"><EmptyState title="لا توجد إيصالات في هذا اليوم" /></div>
        ) : (
          <div className="relative overflow-x-auto">
            <table className="w-full min-w-[720px] text-right">
              <thead className="border-y border-soft text-sm text-ink-700">
                <tr>
                  <th className="px-4 py-2 font-medium">الرقم</th>
                  <th className="px-4 py-2 font-medium">الوقت</th>
                  <th className="px-4 py-2 font-medium">الدافع</th>
                  <th className="px-4 py-2 font-medium">المبلغ</th>
                  <th className="px-4 py-2 font-medium">الطريقة</th>
                  <th className="px-4 py-2 font-medium">المستلم</th>
                  <th className="px-4 py-2 font-medium">الحالة</th>
                  <th className="no-print px-4 py-2"><span className="sr-only">إجراءات</span></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-soft">
                {view.rows.map((row) => {
                  const r = row.receipt
                  return (
                    <tr key={r.no} className={r.status === 'cancelled' ? 'text-ink-500 line-through decoration-ink-500/50' : ''}>
                      <td className="px-4 py-2"><Link to={`/receipts/${r.no}`} className="font-medium text-leaf-700 no-underline hover:underline"><Ltr>{r.no}</Ltr></Link></td>
                      <td className="px-4 py-2 whitespace-nowrap">{formatTime(r.time)}</td>
                      <td className="px-4 py-2">
                        {row.payerName}
                        {row.payerName !== row.studentName && <span className="block text-sm text-ink-700">عن: {row.studentName}</span>}
                      </td>
                      <td className="px-4 py-2 font-semibold"><Money value={r.amount} /></td>
                      <td className="px-4 py-2">{METHOD_LABEL[r.method]}</td>
                      <td className="px-4 py-2">{row.receiverName}</td>
                      <td className="px-4 py-2 no-underline"><ReceiptStatusBadge status={r.status} kind={r.kind} /></td>
                      <td className="no-print px-4 py-2">
                        {canRequestCancel && r.kind === 'payment' && r.status === 'valid' && (
                          <Button size="md" variant="ghost" icon={<Undo2 size={18} aria-hidden />} onClick={() => setDialog({ kind: 'request', row })}>
                            طلب إلغاء
                          </Button>
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>
      <p className="mt-3 text-sm text-ink-500">الإيصال لا يُحذف أبداً. الإلغاء قيد عكسي بالسالب يظهر في يوم اعتماده، ويبقى الإيصال الأصلي مشطوباً.</p>

      {/* dialogs */}
      <ConfirmDialog
        open={dialog?.kind === 'request'}
        title={`طلب إلغاء الإيصال ${dialog?.row?.receipt.no ?? ''}`}
        confirmLabel="إرسال الطلب للمدير"
        tone="danger"
        onClose={close}
        onConfirm={() => {
          setTried(true)
          if (reasonError || !dialog?.row) return
          onRequestCancel(dialog.row.receipt.no, reason)
          setFlash(`أُرسل طلب إلغاء الإيصال ${dialog.row.receipt.no} إلى المدير.`)
          close()
        }}
      >
        <p>المبلغ <Money value={dialog?.row?.receipt.amount ?? 0} /> من {dialog?.row?.payerName}. لا يُلغى الإيصال حتى يوافق المدير.</p>
        <Field label="سبب الإلغاء" error={tried ? reasonError : null}>
          {(a) => <textarea {...a} rows={3} className="field" value={reason} onChange={(e) => setReason(e.target.value)} />}
        </Field>
      </ConfirmDialog>

      <ConfirmDialog
        open={dialog?.kind === 'approve'}
        title="اعتماد إلغاء الإيصال"
        confirmLabel="نعم، ألغِ بقيد عكسي"
        tone="danger"
        onClose={close}
        onConfirm={() => {
          if (!dialog?.row) return
          onApprove(dialog.row.receipt.no)
          setFlash(`أُلغي الإيصال ${dialog.row.receipt.no} وسُجّل قيد عكسي بمبلغ سالب في حصيلة اليوم.`)
          close()
        }}
      >
        <p>
          سيُسجَّل قيد عكسي بمبلغ <strong><Money value={-(dialog?.row?.receipt.amount ?? 0)} /></strong> في حصيلة اليوم، ويبقى الإيصال <Ltr>{dialog?.row?.receipt.no}</Ltr> ظاهراً ومشطوباً.
        </p>
        <p>السبب المذكور: «{dialog?.row?.receipt.cancelRequest?.reason}»</p>
      </ConfirmDialog>

      <ConfirmDialog
        open={dialog?.kind === 'reject'}
        title="رفض طلب الإلغاء"
        confirmLabel="رفض الطلب"
        onClose={close}
        onConfirm={() => {
          if (!dialog?.row) return
          onReject(dialog.row.receipt.no)
          setFlash(`رُفض طلب إلغاء الإيصال ${dialog.row.receipt.no}، وبقي صالحاً.`)
          close()
        }}
      >
        <p>يبقى الإيصال صالحاً كما هو.</p>
      </ConfirmDialog>

      <ConfirmDialog
        open={dialog?.kind === 'close'}
        title="إغلاق صندوق اليوم"
        confirmLabel="أوقّع وأغلق"
        onClose={close}
        onConfirm={() => {
          setFlash('أُغلق صندوق اليوم ووُقّع (شكل فقط في النموذج).')
          close()
        }}
      >
        <p>نقداً: <Money value={s.cash} /> · تحويل: <Money value={s.transfer} /> · الإجمالي: <strong><Money value={s.total} /></strong></p>
        <p>بالتوقيع تقرّ أن المبلغ النقدي في يدك يطابق هذا الرقم.</p>
      </ConfirmDialog>
    </div>
  )
}

function Stat({ label, value, sub, strong }: { label: string; value: ReactNode; sub?: ReactNode; strong?: boolean }) {
  return (
    <div className={`rounded-card p-4 shadow-card ${strong ? 'dark-surface glow-dark text-white' : 'border border-soft bg-surface'}`}>
      <p className={strong ? 'text-white/90' : 'text-ink-700'}>{label}</p>
      <p className="mt-1 text-2xl font-bold">{value}</p>
      {sub && <p className={`mt-1 text-sm ${strong ? 'text-white/90' : 'text-ink-700'}`}>{sub}</p>}
    </div>
  )
}
