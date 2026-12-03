import { CalendarDays, EyeOff, Info, MapPin } from 'lucide-react'
import { formatDayMonth } from '../../data/logic/dates'
import type { PortalView } from '../../data/views'
import { Badge } from '../../components/ui/Badge'
import { Card, Notice, PageHeader } from '../../components/ui/Card'
import { Ltr, Meter, Money } from '../../components/ui/Misc'
import { InstallmentsTable } from '../students/InstallmentsTable'

export interface PortalPageProps {
  view: PortalView
}

/** Preview of the Phase 3 student portal (D-007). */
export function PortalPage({ view }: PortalPageProps) {
  const c = view.current
  const firstName = view.student.name.split(' ')[0] ?? ''
  return (
    <div className="mx-auto max-w-3xl">
      <div className="mb-4">
        <Notice tone="info" icon={<Info size={20} aria-hidden />} title="معاينة — بوابة الطالب في مرحلة لاحقة">
          هكذا سيرى الطالب حسابه من هاتفه. الطلاب فقط لهم حسابات، دون أولياء الأمور.
        </Notice>
      </div>
      <PageHeader title={`مرحباً ${firstName}`} subtitle={<>رقم القيد <Ltr>{view.student.id}</Ltr>{c ? ` · ${c.program.name} — المستوى ${c.enrollment.level}` : ''}</>} />

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <h2 className="mb-3 flex items-center gap-2 text-lg"><CalendarDays size={20} className="text-primary-700" aria-hidden /> حصصي القادمة</h2>
          {view.upcoming.length === 0 ? (
            <p className="text-ink-700">لا توجد حصص قادمة في هذا المستوى.</p>
          ) : (
            <ul className="space-y-2">
              {view.upcoming.map((u) => (
                <li key={u.date} className="rounded-control bg-bg p-3">
                  <p className="font-semibold">{formatDayMonth(u.date)}</p>
                  <p className="text-sm text-ink-700">{u.timeText} · <MapPin size={14} className="inline" aria-hidden /> {u.roomName}</p>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card>
          <h2 className="mb-3 text-lg">حضوري</h2>
          <p className="num text-3xl font-bold">{view.attendance.percent}%</p>
          <div className="my-2"><Meter value={view.attendance.percent} max={100} label={`الحضور ${view.attendance.percent}%`} tone={view.attendance.percent < 50 ? 'danger' : 'primary'} /></div>
          <p className="text-sm text-ink-700">من {view.attendance.recorded} حصة: غياب {view.attendance.absent} · تأخير {view.attendance.late}</p>
        </Card>

        {c && (
          <Card>
            <h2 className="mb-3 text-lg">حسابي</h2>
            <InstallmentsTable view={c} showReceipts={false} />
          </Card>
        )}

        <Card>
          <h2 className="mb-3 text-lg">درجاتي</h2>
          {view.gradesHidden ? (
            <div className="rounded-control bg-bg p-4 text-center">
              <EyeOff size={32} className="mx-auto text-ink-500" aria-hidden />
              <p className="mt-2 font-semibold">تظهر درجاتك بعد سداد المتبقي</p>
              {c && <p className="mt-1 text-ink-700">المتبقي: <Money value={c.balance.remaining} /></p>}
              {c?.blockedFromExam && <p className="mt-2"><Badge tone="danger">لا يمكنك دخول الاختبار النهائي حتى السداد</Badge></p>}
            </div>
          ) : view.grades ? (
            <dl className="space-y-2">
              <div className="flex justify-between"><dt>النصفي</dt><dd className="num font-semibold">{view.grades.scores.midterm ?? '—'} / {view.grades.weights.midterm}</dd></div>
              <div className="flex justify-between"><dt>النهائي</dt><dd className="num font-semibold">{view.grades.scores.final ?? '—'} / {view.grades.weights.final}</dd></div>
              <div className="flex justify-between"><dt>الأعمال والحضور</dt><dd className="num font-semibold">{view.grades.scores.coursework ?? '—'} / {view.grades.weights.coursework}</dd></div>
            </dl>
          ) : (
            <p className="text-ink-700">لا توجد درجات بعد.</p>
          )}
        </Card>
      </div>
    </div>
  )
}
