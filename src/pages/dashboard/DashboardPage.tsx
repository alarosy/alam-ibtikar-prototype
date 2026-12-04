import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { AlertTriangle, CalendarCheck, CalendarDays, HandCoins, TrendingUp, UserPlus, Users, UserX, Wallet } from 'lucide-react'
import { formatDateLong } from '../../data/logic/dates'
import type { DashboardView } from '../../data/views'
import { Badge } from '../../components/ui/Badge'
import { ButtonLink } from '../../components/ui/Button'
import { Eyebrow, Hero } from '../../components/ui/Card'
import { Kpi, Meter, Money } from '../../components/ui/Misc'

export interface DashboardPageProps {
  view: DashboardView
  firstName: string
  minGroupSize: number
}

/** The eight KPIs the director chose (REQUIREMENTS §8): four money/people figures in the hero, four below. */
export function DashboardPage({ view: v, firstName, minGroupSize }: DashboardPageProps) {
  const groups = [...v.groups].sort((a, b) => a.enrolled / a.capacity - b.enrolled / b.capacity)
  const s = v.sessionsToday
  return (
    <div>
      <Hero
        eyebrow="لوحة المدير"
        title={<>مساء الخير، {firstName}</>}
        subtitle={`${formatDateLong(v.today)} · هذا ما يحدث في المعهد اليوم.`}
        action={
          <ButtonLink to="/payments" icon={<HandCoins size={20} aria-hidden />}>
            بانتظار الدفع ({v.pendingPayments})
          </ButtonLink>
        }
      >
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <Kpi dark label="الطلبة النشطون" value={v.activeStudents} icon={<Users size={20} />} sub={v.activeByBranch.map((b) => `${b.name}: ${b.count}`).join(' · ')} />
          <CardLink to="/cashbox">
            <Kpi
              dark
              label="حصيلة اليوم"
              value={<Money value={v.todaySummary.total} />}
              icon={<Wallet size={20} />}
              sub={<>نقداً <Money value={v.todaySummary.cash} /> · تحويل <Money value={v.todaySummary.transfer} /></>}
            />
          </CardLink>
          <Kpi dark label="حصيلة الشهر" value={<Money value={v.monthTotal} />} icon={<TrendingUp size={20} />} sub={<>نوفمبر كاملاً: <Money value={v.lastMonthTotal} /></>} />
          <CardLink to="/payments">
            <Kpi
              dark
              tone="danger"
              label="المبالغ المتأخرة"
              value={<Money value={v.overdueTotal} />}
              icon={<AlertTriangle size={20} />}
              sub={`عند ${v.overdueStudents} طالباً — ممنوعون من الاختبار حتى السداد`}
            />
          </CardLink>
        </div>
      </Hero>

      <Eyebrow>متابعة اليوم</Eyebrow>
      <h2 className="mb-4 text-2xl font-extrabold">الدورات والحضور والتسجيل</h2>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="sm:col-span-2 xl:row-span-2">
          <Kpi label="الدورات الجارية ونسبة امتلائها" value={`${v.groups.filter((g) => g.status === 'running').length} مجموعة`} icon={<CalendarDays size={22} />}>
            <ul className="max-h-80 space-y-3 overflow-y-auto ps-1">
              {groups.map((g) => {
                const low = g.enrolled < minGroupSize
                return (
                  <li key={g.id}>
                    <div className="mb-1 flex items-center justify-between gap-2 text-sm">
                      <span className="truncate">
                        <strong>{g.code}</strong> · {g.programName}
                      </span>
                      <span className="flex shrink-0 items-center gap-2">
                        {g.status === 'postponed' && <Badge tone="warning">مؤجلة</Badge>}
                        <span className="num">{g.enrolled} من {g.capacity}</span>
                      </span>
                    </div>
                    <Meter value={g.enrolled} max={g.capacity} tone={low ? 'warning' : 'primary'} label={`${g.code}: ${g.enrolled} من ${g.capacity}`} />
                  </li>
                )
              })}
            </ul>
            <p className="mt-3 text-sm text-ink-700">المجموعة التي لا يكتمل فيها {minGroupSize} طلاب تُؤجَّل.</p>
          </Kpi>
        </div>

        <CardLink to="/attendance">
          <Kpi
            label="نسبة الغياب"
            value={`${v.absencePercent}%`}
            icon={<UserX size={22} />}
            tone={v.absenceAlerts > 0 ? 'warning' : 'primary'}
            sub={`${v.absenceAlerts} طلاب تجاوزوا حد الغياب 50% (تنبيه فقط)`}
          >
            <p className="text-sm text-ink-700">الأعلى غياباً: {v.worstGroups.map((g) => `${g.code} (${g.percent}%)`).join('، ')}</p>
          </Kpi>
        </CardLink>

        <CardLink to="/students">
          <Kpi label="التسجيلات الجديدة" value={v.newThisMonth} icon={<UserPlus size={22} />} sub={`هذا الشهر · منها ${v.pendingPayments} بانتظار الدفعة الأولى`} />
        </CardLink>

        <CardLink to="/attendance" className="sm:col-span-2 xl:col-span-2">
          <Kpi label="حصص اليوم" value={s.total} icon={<CalendarCheck size={22} />}>
            <div className="flex flex-wrap gap-2">
              <Badge tone="success">سُجّل حضورها: {s.recorded}</Badge>
              <Badge tone="warning">جارية ولم يُسجَّل حضورها: {s.inProgress}</Badge>
              <Badge tone="neutral">تبدأ لاحقاً: {s.later}</Badge>
            </div>
          </Kpi>
        </CardLink>
      </div>
    </div>
  )
}

function CardLink({ to, className = '', children }: { to: string; className?: string; children: ReactNode }) {
  return (
    <Link to={to} className={`block rounded-card transition-transform hover:-translate-y-0.5 ${className}`}>
      {children}
    </Link>
  )
}
