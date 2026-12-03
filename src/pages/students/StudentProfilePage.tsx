import { useState } from 'react'
import { Link } from 'react-router'
import { AlertTriangle, ArrowRight, Award, EyeOff, HandCoins, Lock, UserPlus } from 'lucide-react'
import { formatDateLong } from '../../data/logic/dates'
import type { StudentProfile } from '../../data/views'
import { FrozenBadge, OverdueBadge, SheetStatusBadge, StudentStatusBadge } from '../../components/labels'
import { Badge } from '../../components/ui/Badge'
import { ButtonLink } from '../../components/ui/Button'
import { Card, EmptyState, Notice, PageHeader } from '../../components/ui/Card'
import { DataList, Ltr, Money, Tabs } from '../../components/ui/Misc'
import { InstallmentsTable } from './InstallmentsTable'

export interface StudentProfilePageProps {
  profile: StudentProfile
  canReceive: boolean
  canEnroll: boolean
}

type Tab = 'info' | 'enrollments' | 'account' | 'grades'

const ENROLLMENT_STATUS = {
  pending: { label: 'بانتظار الدفعة الأولى', tone: 'warning' },
  active: { label: 'جارٍ', tone: 'success' },
  completed: { label: 'مكتمل', tone: 'primary' },
  withdrawn: { label: 'منسحب', tone: 'neutral' },
  frozen: { label: 'مجمّد', tone: 'info' },
} as const

export function StudentProfilePage({ profile, canReceive, canEnroll }: StudentProfilePageProps) {
  const [tab, setTab] = useState<Tab>('info')
  const { student: s } = profile
  const payable = profile.enrollments.find((v) => (v.enrollment.status === 'active' || v.enrollment.status === 'pending') && v.balance.remaining > 0)
  const initials = s.name.split(' ').slice(0, 2).map((w) => w[0]).join(' ')

  const action = canReceive && payable ? (
    <ButtonLink to={`/payments/${payable.enrollment.id}`} icon={<HandCoins size={20} aria-hidden />}>استلام دفعة</ButtonLink>
  ) : canEnroll && s.status !== 'withdrawn' ? (
    <ButtonLink to="/students/new" variant="secondary" icon={<UserPlus size={20} aria-hidden />}>تسجيل في مستوى جديد</ButtonLink>
  ) : null

  return (
    <div>
      <PageHeader
        back={
          <Link to="/students" className="mb-2 inline-flex items-center gap-1 font-medium text-primary-700 hover:underline">
            <ArrowRight size={18} aria-hidden /> الطلاب
          </Link>
        }
        title={
          <span className="flex items-center gap-3">
            <span className="grid size-14 shrink-0 place-items-center rounded-full bg-primary-100 text-lg font-bold text-primary-800" aria-hidden>{initials}</span>
            <span className="min-w-0">
              {s.name}
              <span className="mt-1 flex flex-wrap items-center gap-2 text-base font-normal">
                <Ltr className="text-ink-700">{s.id}</Ltr>
                <StudentStatusBadge status={s.status} />
                {profile.overdue > 0 && <OverdueBadge />}
              </span>
            </span>
          </span>
        }
        action={action}
      />

      {profile.overdue > 0 && (
        <div className="mb-5">
          <Notice tone="danger" icon={<AlertTriangle size={20} aria-hidden />} title={<>عليه قسط متأخر: <Money value={profile.overdue} /></>}>
            ممنوع من الاختبار النهائي، وشهادته محجوزة، ودرجاته مخفية في حسابه حتى يسدّد.
          </Notice>
        </div>
      )}
      {s.note && (
        <div className="mb-5">
          <Notice tone="info">{s.note}</Notice>
        </div>
      )}

      <Tabs<Tab>
        label="أقسام ملف الطالب"
        value={tab}
        onChange={setTab}
        tabs={[
          { value: 'info', label: 'البيانات' },
          { value: 'enrollments', label: `التسجيلات (${profile.enrollments.length})` },
          { value: 'account', label: 'الحساب والأقساط' },
          { value: 'grades', label: 'الدرجات والشهادات' },
        ]}
      />

      {tab === 'info' && (
        <Card>
          <DataList
            items={[
              { label: 'الاسم الرباعي', value: s.name },
              { label: 'الجنس', value: s.gender === 'f' ? 'أنثى' : 'ذكر' },
              { label: 'تاريخ الميلاد', value: <>{formatDateLong(s.birthDate)} <span className="text-ink-500">({profile.age} سنة)</span></> },
              { label: 'الرقم الوطني', value: profile.nationalId ? <Ltr>{profile.nationalId}</Ltr> : <Hidden /> },
              { label: 'هاتف الطالب', value: profile.phone ? <Ltr>{profile.phone}</Ltr> : <Hidden /> },
              { label: 'هاتف ولي الأمر', value: profile.guardianPhone ? <Ltr>{profile.guardianPhone}</Ltr> : profile.phone ? '—' : <Hidden /> },
              { label: 'المؤهل الدراسي', value: s.qualification },
              { label: 'الفرع', value: profile.branchName },
              { label: 'تاريخ التسجيل في المعهد', value: formatDateLong(s.registeredAt) },
              {
                label: 'أخ أو أخت في المعهد',
                value: profile.sibling ? <Link className="text-primary-700 hover:underline" to={`/students/${profile.sibling.id}`}>{profile.sibling.name}</Link> : '—',
              },
            ]}
          />
          <p className="mt-6 text-sm text-ink-500">صورة الطالب ووثائقه تُحفظ في مكان خاص لا يصل إليه إلا المخوَّلون (لا تظهر في النموذج).</p>
        </Card>
      )}

      {tab === 'enrollments' && (
        <div className="space-y-3">
          {profile.enrollments.length === 0 && <EmptyState title="لا توجد تسجيلات" />}
          {profile.enrollments.map((v) => {
            const st = ENROLLMENT_STATUS[v.enrollment.status]
            return (
              <Card key={v.enrollment.id}>
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h3 className="text-lg font-semibold">{v.program.name} — المستوى {v.enrollment.level}</h3>
                    <p className="text-ink-700">مجموعة {v.group.code} · {v.scheduleText}</p>
                    <p className="text-sm text-ink-700">
                      {formatDateLong(v.cycle.start)} – {formatDateLong(v.cycle.end)} · المدرّس: {v.teacherName}{v.roomName ? ` · ${v.roomName}` : ''}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {v.enrollment.status === 'frozen' ? <FrozenBadge /> : <Badge tone={st.tone}>{st.label}</Badge>}
                    {v.blockedFromExam && <Badge tone="danger" icon={<Lock size={14} aria-hidden />}>ممنوع من الاختبار</Badge>}
                  </div>
                </div>
              </Card>
            )
          })}
        </div>
      )}

      {tab === 'account' && (
        <div className="grid gap-4 lg:grid-cols-2">
          {profile.enrollments.map((v) => (
            <Card key={v.enrollment.id}>
              <h3 className="text-lg font-semibold">{v.program.name} — المستوى {v.enrollment.level}</h3>
              <p className="mb-4 text-sm text-ink-700">الدافع: {v.payerName} · سُجّل {formatDateLong(v.enrollment.createdAt)}</p>
              <InstallmentsTable view={v} />
              {v.enrollment.status === 'withdrawn' && <p className="mt-3 text-sm text-ink-700">انسحب الطالب. لا يُعاد أي مبلغ.</p>}
            </Card>
          ))}
        </div>
      )}

      {tab === 'grades' && (
        <div className="space-y-4">
          {profile.grades.length === 0 && <EmptyState title="لا توجد درجات بعد" />}
          {profile.grades.map((g) => (
            <Card key={g.sheetId}>
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-lg font-semibold">{g.programName} — المستوى {g.level} <span className="text-base font-normal text-ink-700">({g.groupCode})</span></h3>
                <SheetStatusBadge status={g.sheetStatus} />
              </div>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
                <Score label={`النصفي /${g.weights.midterm}`} value={g.scores.midterm} />
                <Score label={`النهائي /${g.weights.final}`} value={g.scores.final} />
                <Score label={`الأعمال والحضور /${g.weights.coursework}`} value={g.scores.coursework} />
                <Score label="المجموع /100" value={g.total} strong />
                <div className="rounded-control bg-bg p-3"><p className="text-sm text-ink-700">التقدير</p><p className="font-bold">{g.label ?? '—'}</p></div>
              </div>
            </Card>
          ))}
          {profile.certificates.length > 0 && (
            <Card>
              <h3 className="mb-3 text-lg font-semibold">الشهادات</h3>
              <ul className="divide-y divide-soft">
                {profile.certificates.map((c) => (
                  <li key={c.serial} className="flex flex-wrap items-center justify-between gap-2 py-2">
                    <span className="flex items-center gap-2"><Award size={18} className="text-accent-700" aria-hidden /> المستوى {c.level} · <Ltr>{c.serial}</Ltr></span>
                    <span className="flex items-center gap-2">
                      {c.status === 'valid' ? <Badge tone="success">صالحة</Badge> : <Badge tone="danger">ملغاة</Badge>}
                      <Link to={`/verify/${c.serial}`} className="inline-flex min-h-11 items-center text-primary-700 hover:underline">صفحة التحقق</Link>
                    </span>
                  </li>
                ))}
              </ul>
            </Card>
          )}
        </div>
      )}
    </div>
  )
}

function Hidden() {
  return (
    <span className="inline-flex items-center gap-1 text-ink-500">
      <EyeOff size={16} aria-hidden /> مخفي عن دورك
    </span>
  )
}

function Score({ label, value, strong }: { label: string; value: number | null; strong?: boolean }) {
  return (
    <div className="rounded-control bg-bg p-3">
      <p className="text-sm text-ink-700">{label}</p>
      <p className={`num ${strong ? 'text-xl font-bold' : 'text-lg font-semibold'}`}>{value ?? '—'}</p>
    </div>
  )
}
