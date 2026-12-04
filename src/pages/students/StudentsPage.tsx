import { useMemo, useState } from 'react'
import { Link } from 'react-router'
import { ChevronLeft, Search, UserPlus } from 'lucide-react'
import type { Program, StudentStatus } from '../../data/types'
import type { StudentRow } from '../../data/views'
import { OverdueBadge, STUDENT_STATUSES, StudentStatusBadge, studentStatusLabel } from '../../components/labels'
import { ButtonLink } from '../../components/ui/Button'
import { Card, EmptyState, PageHeader } from '../../components/ui/Card'
import { Ltr, Money } from '../../components/ui/Misc'

export interface StudentsPageProps {
  rows: StudentRow[]
  programs: Program[]
  canCreate: boolean
  showMoney: boolean
  showPhone: boolean
}

const PAGE = 30

export function StudentsPage({ rows, programs, canCreate, showMoney, showPhone }: StudentsPageProps) {
  const [q, setQ] = useState('')
  const [programId, setProgramId] = useState('')
  const [status, setStatus] = useState<StudentStatus | ''>('')
  const [lateOnly, setLateOnly] = useState(false)
  const [limit, setLimit] = useState(PAGE)

  const filtered = useMemo(() => {
    const term = q.trim()
    return rows.filter(
      (r) =>
        (!term || r.name.includes(term) || r.id.includes(term) || (r.phone ?? '').includes(term)) &&
        (!programId || r.programId === programId) &&
        (!status || r.status === status) &&
        (!lateOnly || r.overdue > 0),
    )
  }, [rows, q, programId, status, lateOnly])
  const shown = filtered.slice(0, limit)

  return (
    <div>
      <PageHeader
        eyebrow="التسجيل"
        title="الطلاب"
        subtitle={`${rows.filter((r) => r.status === 'active').length} طالباً نشطاً`}
        action={canCreate && <ButtonLink to="/students/new" icon={<UserPlus size={20} aria-hidden />}>تسجيل طالب جديد</ButtonLink>}
      />

      <Card className="mb-5">
        <div className="grid gap-3 md:grid-cols-[2fr_1fr_1fr]">
          <div className="relative">
            <Search size={20} className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-ink-500" aria-hidden />
            <label htmlFor="st-q" className="sr-only">ابحث</label>
            <input id="st-q" className="field ps-10" placeholder="ابحث بالاسم أو رقم القيد أو الهاتف" value={q} onChange={(e) => { setQ(e.target.value); setLimit(PAGE) }} />
          </div>
          <div>
            <label htmlFor="st-p" className="sr-only">الدورة</label>
            <select id="st-p" className="field" value={programId} onChange={(e) => { setProgramId(e.target.value); setLimit(PAGE) }}>
              <option value="">كل الدورات</option>
              {programs.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="st-s" className="sr-only">الحالة</label>
            <select id="st-s" className="field" value={status} onChange={(e) => { setStatus(e.target.value as StudentStatus | ''); setLimit(PAGE) }}>
              <option value="">كل الحالات</option>
              {STUDENT_STATUSES.map((s) => <option key={s} value={s}>{studentStatusLabel(s)}</option>)}
            </select>
          </div>
        </div>
        <label className="mt-3 inline-flex min-h-11 cursor-pointer items-center gap-2">
          <input type="checkbox" className="size-5 accent-leaf-700" checked={lateOnly} onChange={(e) => { setLateOnly(e.target.checked); setLimit(PAGE) }} />
          المتأخرون في الدفع فقط
        </label>
      </Card>

      <p className="mb-2 text-ink-700" aria-live="polite">النتائج: <span className="num">{filtered.length}</span></p>

      {filtered.length === 0 ? (
        <EmptyState title="لا يوجد طالب يطابق البحث">جرّب كلمة أقصر، أو أزل التصفية.</EmptyState>
      ) : (
        <Card pad="none">
          {/* Desktop table */}
          <table className="hidden w-full text-right xl:table">
            <thead className="border-b border-soft text-sm text-ink-700">
              <tr>
                <th className="px-4 py-3 font-medium">رقم القيد</th>
                <th className="px-4 py-3 font-medium">الاسم</th>
                <th className="px-4 py-3 font-medium">الدورة الحالية</th>
                {showPhone && <th className="px-4 py-3 font-medium">الهاتف</th>}
                <th className="px-4 py-3 font-medium">الحالة</th>
                {showMoney && <th className="px-4 py-3 font-medium">المتبقي</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-soft">
              {shown.map((r) => (
                <tr key={r.id} className="hover:bg-bg">
                  <td className="px-4 py-3"><Ltr>{r.id}</Ltr></td>
                  <td className="px-4 py-3">
                    <Link to={`/students/${r.id}`} className="font-semibold text-ink-900 hover:text-leaf-700 hover:underline">{r.name}</Link>
                  </td>
                  <td className="px-4 py-3 text-ink-700">
                    {r.current ?? '—'}
                    {r.groupCode && <span className="block text-sm">مجموعة {r.groupCode}</span>}
                  </td>
                  {showPhone && <td className="px-4 py-3">{r.phone ? <Ltr>{r.phone}</Ltr> : <span className="text-ink-500">مخفي</span>}</td>}
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-1"><StudentStatusBadge status={r.status} />{r.overdue > 0 && <OverdueBadge />}</div>
                  </td>
                  {showMoney && <td className="px-4 py-3">{r.remaining > 0 ? <Money value={r.remaining} className={r.overdue > 0 ? 'font-semibold text-danger-700' : ''} /> : <span className="text-ink-500">—</span>}</td>}
                </tr>
              ))}
            </tbody>
          </table>

          {/* Phone list */}
          <ul className="divide-y divide-soft xl:hidden">
            {shown.map((r) => (
              <li key={r.id}>
                <Link to={`/students/${r.id}`} className="flex items-center gap-3 px-4 py-3 hover:bg-bg">
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold">{r.name}</p>
                    <p className="text-sm text-ink-700"><Ltr>{r.id}</Ltr> · {r.current ?? '—'}</p>
                    <div className="mt-1 flex flex-wrap gap-1"><StudentStatusBadge status={r.status} />{r.overdue > 0 && <OverdueBadge />}</div>
                  </div>
                  <ChevronLeft size={20} className="shrink-0 text-ink-500" aria-hidden />
                </Link>
              </li>
            ))}
          </ul>

          {filtered.length > limit && (
            <div className="border-t border-soft p-3 text-center">
              <button type="button" className="min-h-11 px-4 font-semibold text-leaf-700 hover:underline" onClick={() => setLimit((l) => l + PAGE)}>
                عرض المزيد ({filtered.length - limit} متبقٍ)
              </button>
            </div>
          )}
        </Card>
      )}
    </div>
  )
}
