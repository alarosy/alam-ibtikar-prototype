import { useState, type ReactNode } from 'react'
import { BadgeCheck, CircleX, SearchX } from 'lucide-react'
import { formatDateLong } from '../../data/logic/dates'
import type { VerifyView } from '../../data/views'
import { DemoBanner } from '../../components/layout/DemoBanner'
import { Logo } from '../../components/layout/Logo'
import { Eyebrow } from '../../components/ui/Card'
import { Button } from '../../components/ui/Button'
import { Ltr } from '../../components/ui/Misc'

export interface VerifyPageProps {
  view: VerifyView | null
  dateText: string
  onCheck: (serial: string) => void
}

/**
 * Public page opened by the certificate's QR code. Shows name, course, date and status only —
 * never the national ID (CLAUDE.md §6.8).
 */
export function VerifyPage({ view, dateText, onCheck }: VerifyPageProps) {
  const [serial, setSerial] = useState(view?.serial ?? '')
  return (
    <div className="glow-page min-h-dvh">
      <DemoBanner dateText={dateText} />
      <header className="dark-surface glow-dark px-4 pt-6 pb-24 text-white">
        <div className="mx-auto max-w-lg">
          <Logo compact onDark />
          <div className="mt-8">
            <Eyebrow dark>صفحة عامة</Eyebrow>
            <h1 className="font-display text-[2rem] leading-[2.75rem] font-extrabold text-white sm:text-[2.5rem] sm:leading-[3.25rem]">التحقق من شهادة</h1>
            <p className="mt-2 text-white/85">تأكد أن الشهادة صادرة فعلاً عن معهد عالم الابتكار.</p>
          </div>
        </div>
      </header>
      <main className="mx-auto -mt-16 max-w-lg px-4 pb-10">

        {view && (
          <section className="mb-6 rounded-card border border-soft bg-surface p-6 shadow-dialog" aria-live="polite">
            {!view.found ? (
              <div className="text-center">
                <SearchX size={48} className="mx-auto text-ink-500" aria-hidden />
                <p className="mt-2 text-xl font-semibold">لا توجد شهادة بهذا الرقم</p>
                <p className="mt-1 text-ink-700">تأكد من الرقم المكتوب على الشهادة: <Ltr>{view.serial}</Ltr></p>
              </div>
            ) : (
              <>
                <div className={`mb-4 flex items-center gap-3 rounded-control p-3 ${view.status === 'valid' ? 'bg-success-50 text-success-700' : 'bg-danger-50 text-danger-700'}`}>
                  {view.status === 'valid' ? <BadgeCheck size={32} aria-hidden /> : <CircleX size={32} aria-hidden />}
                  <p className="text-xl font-bold">{view.status === 'valid' ? 'شهادة صحيحة صادرة عن المعهد' : 'هذه الشهادة ملغاة'}</p>
                </div>
                <dl className="space-y-3">
                  <Row label="الاسم" value={view.studentName} />
                  <Row label="الدورة" value={`${view.programName} — المستوى ${view.level}`} />
                  <Row label="تاريخ الإصدار" value={formatDateLong(view.issuedAt)} />
                  <Row label="الرقم التسلسلي" value={<Ltr>{view.serial}</Ltr>} />
                  {view.revokeReason && <Row label="سبب الإلغاء" value={view.revokeReason} />}
                </dl>
              </>
            )}
          </section>
        )}

        <form
          className="rounded-card border border-soft bg-surface p-6 shadow-card"
          onSubmit={(e) => {
            e.preventDefault()
            if (serial.trim()) onCheck(serial.trim())
          }}
        >
          <label htmlFor="serial" className="mb-1.5 block font-medium">تحقق من رقم آخر</label>
          <div className="flex gap-2">
            <input id="serial" className="field num" dir="ltr" placeholder="C-26-0001" value={serial} onChange={(e) => setSerial(e.target.value)} />
            <Button type="submit">تحقق</Button>
          </div>
        </form>
        <p className="mt-6 text-center text-sm text-ink-500">هذه الصفحة عامة، ولا تعرض أي بيانات شخصية غير الاسم.</p>
      </main>
    </div>
  )
}

function Row({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="flex flex-wrap justify-between gap-2 border-b border-soft pb-2">
      <dt className="text-ink-700">{label}</dt>
      <dd className="font-semibold">{value}</dd>
    </div>
  )
}
