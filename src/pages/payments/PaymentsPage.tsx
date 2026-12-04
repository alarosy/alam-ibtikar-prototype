import { useState, type ReactNode } from 'react'
import { Link } from 'react-router'
import { AlertTriangle, HandCoins, Lock, Search } from 'lucide-react'
import { formatDateLong } from '../../data/logic/dates'
import type { PaymentQueueItem } from '../../data/views'
import { Badge } from '../../components/ui/Badge'
import { ButtonLink } from '../../components/ui/Button'
import { Card, EmptyState, Notice, PageHeader } from '../../components/ui/Card'
import { Ltr, Money } from '../../components/ui/Misc'

export interface PaymentsPageProps {
  items: PaymentQueueItem[]
  canReceive: boolean
  receiverNames: string[]
}

export function PaymentsPage({ items, canReceive, receiverNames }: PaymentsPageProps) {
  const [q, setQ] = useState('')
  const match = (i: PaymentQueueItem) => !q.trim() || i.studentName.includes(q.trim()) || i.studentId.includes(q.trim())
  const first = items.filter((i) => i.kind === 'first' && match(i))
  const due = items.filter((i) => i.kind === 'installment' && match(i))

  return (
    <div>
      <PageHeader
        eyebrow="المالية"
        title="استلام الدفعات"
        subtitle={canReceive ? 'اختر الطالب ثم «استلام». يصدر الإيصال برقم تلقائي.' : 'قائمة للاطلاع فقط.'}
      />
      {!canReceive && (
        <div className="mb-5">
          <Notice tone="info" icon={<Lock size={20} aria-hidden />} title="استلام الأموال ليس من صلاحياتك">
            يستلم المال حالياً: {receiverNames.join('، ')}. تُمنح هذه الصلاحية من «الإعدادات ← الصلاحيات».
          </Notice>
        </div>
      )}

      <div className="relative mb-5 max-w-md">
        <Search size={20} className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-ink-500" aria-hidden />
        <label htmlFor="pay-search" className="sr-only">ابحث بالاسم أو رقم القيد</label>
        <input id="pay-search" className="field ps-10" placeholder="ابحث بالاسم أو رقم القيد" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>

      <Section title="تسجيلات جديدة بانتظار الدفعة الأولى" count={first.length}>
        {first.length === 0 ? <EmptyState title="لا توجد تسجيلات بانتظار الدفع" /> : first.map((i) => <Row key={i.enrollmentId} i={i} canReceive={canReceive} />)}
      </Section>

      <Section title="أقساط مستحقة" count={due.length}>
        {due.length === 0 ? <EmptyState title="لا توجد أقساط مستحقة" /> : due.map((i) => <Row key={i.enrollmentId} i={i} canReceive={canReceive} />)}
      </Section>
    </div>
  )
}

function Section({ title, count, children }: { title: string; count: number; children: ReactNode }) {
  return (
    <Card className="mb-5">
      <h2 className="mb-3 flex items-center gap-2 text-lg">
        {title}
        <span className="num rounded-full bg-bg px-2 text-base text-ink-700">{count}</span>
      </h2>
      <ul className="divide-y divide-soft">{children}</ul>
    </Card>
  )
}

function Row({ i, canReceive }: { i: PaymentQueueItem; canReceive: boolean }) {
  return (
    <li className="flex flex-wrap items-center justify-between gap-3 py-3">
      <div className="min-w-0">
        <Link to={`/students/${i.studentId}`} className="font-semibold text-ink-900 hover:text-leaf-700 hover:underline">
          {i.studentName}
        </Link>
        <p className="text-sm text-ink-700">
          <Ltr>{i.studentId}</Ltr> · {i.label}
        </p>
        <p className="mt-1 flex flex-wrap items-center gap-2 text-sm">
          {i.kind === 'first' ? (
            <Badge tone="warning">مسجّل مبدئياً</Badge>
          ) : i.overdue ? (
            <Badge tone="danger" icon={<AlertTriangle size={14} aria-hidden />}>متأخر منذ {formatDateLong(i.dueDate)}</Badge>
          ) : (
            <Badge tone="info">يستحق {formatDateLong(i.dueDate)}</Badge>
          )}
        </p>
      </div>
      <div className="flex items-center gap-3">
        <Money value={i.amount} className="text-lg font-bold" />
        {canReceive && (
          <ButtonLink to={`/payments/${i.enrollmentId}`} size="md" icon={<HandCoins size={18} aria-hidden />}>
            استلام
          </ButtonLink>
        )}
      </div>
    </li>
  )
}
