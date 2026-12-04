import { Link } from 'react-router'
import { ChevronLeft } from 'lucide-react'
import type { SheetSummaryView } from '../../data/views'
import { SheetStatusBadge } from '../../components/labels'
import { Card, EmptyState, PageHeader } from '../../components/ui/Card'

export interface GradesPageProps {
  sheets: SheetSummaryView[]
  isDirector: boolean
}

export function GradesPage({ sheets, isDirector }: GradesPageProps) {
  const waiting = sheets.filter((s) => s.status === 'submitted')
  const drafts = sheets.filter((s) => s.status === 'draft')
  const approved = sheets.filter((s) => s.status === 'approved')
  return (
    <div>
      <PageHeader
        eyebrow="الشؤون الأكاديمية"
        title={isDirector ? 'الدرجات' : 'درجات مجموعاتي'}
        subtitle={isDirector ? 'المعلم يُدخل الدرجات، والمدير يعتمدها. بعد الاعتماد لا تُعدَّل إلا بموافقة المدير مع ذكر السبب.' : 'أدخل الدرجات، ثم أرسل الكشف للمدير ليعتمده.'}
      />
      {isDirector && <List title="بانتظار اعتمادك" items={waiting} empty="لا توجد كشوف بانتظار الاعتماد" highlight />}
      <List title={isDirector ? 'كشوف قيد الإدخال' : 'كشوف قيد الإدخال'} items={drafts} empty="لا توجد كشوف قيد الإدخال" />
      {!isDirector && waiting.length > 0 && <List title="أُرسلت للمدير" items={waiting} empty="" />}
      <List title="كشوف معتمدة" items={approved} empty="لا توجد كشوف معتمدة" />
    </div>
  )
}

function List({ title, items, empty, highlight }: { title: string; items: SheetSummaryView[]; empty: string; highlight?: boolean }) {
  return (
    <Card className={`mb-5 ${highlight && items.length ? 'border-2 border-warning-700/30' : ''}`}>
      <h2 className="mb-3 flex items-center gap-2 text-lg">
        {title} <span className="num rounded-full bg-bg px-2 text-base text-ink-700">{items.length}</span>
      </h2>
      {items.length === 0 ? (
        <EmptyState title={empty} />
      ) : (
        <ul className="divide-y divide-soft">
          {items.map((s) => (
            <li key={s.id}>
              <Link to={`/grades/${s.id}`} className="flex items-center gap-3 py-3 hover:bg-bg sm:px-2">
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">
                    {s.groupCode} · {s.programName} — المستوى {s.level}
                  </p>
                  <p className="text-sm text-ink-700">
                    {s.cycleLabel} · {s.teacherName} · اكتمل <span className="num">{s.filled}</span> من <span className="num">{s.count}</span>
                  </p>
                </div>
                <SheetStatusBadge status={s.status} />
                <ChevronLeft size={20} className="shrink-0 text-ink-500" aria-hidden />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Card>
  )
}
