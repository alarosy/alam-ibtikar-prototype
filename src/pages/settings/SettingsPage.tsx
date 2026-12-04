import { useState, type ReactNode } from 'react'
import { History, Lock, PencilLine } from 'lucide-react'
import { addDays, formatDateLong } from '../../data/logic/dates'
import { dinars, formatMoney } from '../../data/logic/money'
import { effectiveValue } from '../../data/logic/settings'
import type { Bands, Versioned, Weights } from '../../data/types'
import type { SettingsView, VersionedKey } from '../../data/views'
import { roleLabel } from '../../auth/roles'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { Card, Notice, PageHeader } from '../../components/ui/Card'
import { ConfirmDialog } from '../../components/ui/Dialog'
import { Field } from '../../components/ui/Field'
import { Money, Tabs } from '../../components/ui/Misc'

export interface SettingsPageProps {
  view: SettingsView
  onSaveVersioned: (key: VersionedKey, programId: string | null, value: number, effectiveFrom: string) => void
  onSaveGradeRules: (rules: { weights: Weights; bands: Bands; passMark: number }) => void
  onSetDiscretionaryMax: (percent: number) => void
  onSetReceiver: (staffId: string, on: boolean) => void
}

type Tab = 'fees' | 'discounts' | 'grades' | 'rate' | 'permissions'

function Pending() {
  return <Badge tone="warning">قيمة مبدئية — تنتظر تأكيد المدير</Badge>
}

export function SettingsPage(props: SettingsPageProps) {
  const { view } = props
  const [tab, setTab] = useState<Tab>('fees')
  const [flash, setFlash] = useState<string | null>(null)
  const st = view.settings

  return (
    <div>
      <PageHeader
        eyebrow="الإدارة" title="الإعدادات" subtitle="كل تغيير مالي يُحفظ بتاريخ سريان: لا يمس التسجيلات السابقة، ويُحفظ سجله." />
      <Tabs<Tab>
        label="أقسام الإعدادات"
        value={tab}
        onChange={(t) => {
          setTab(t)
          setFlash(null)
        }}
        tabs={[
          { value: 'fees', label: 'الرسوم' },
          { value: 'discounts', label: 'الخصومات والأقساط' },
          { value: 'grades', label: 'الدرجات والتقديرات' },
          { value: 'rate', label: 'أجر الحصة' },
          { value: 'permissions', label: 'الصلاحيات' },
        ]}
      />
      {flash && <div className="mb-4"><Notice tone="success">{flash}</Notice></div>}

      {tab === 'fees' && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-ink-700">رسوم المستوى الواحد لكل دورة.</p>
            <Pending />
          </div>
          {view.programs.map((p) => (
            <VersionedRow
              key={p.id}
              title={p.name}
              versions={st.levelFees[p.id] ?? []}
              today={view.today}
              kind="money"
              onSave={(v, d) => {
                props.onSaveVersioned('levelFee', p.id, v, d)
                setFlash(`سعر «${p.name}» الجديد ${formatMoney(v)} يسري من ${formatDateLong(d)}.`)
              }}
            />
          ))}
          <VersionedRow
            title="رسوم التسجيل (مرة لكل دورة)"
            versions={st.registrationFee}
            today={view.today}
            kind="money"
            onSave={(v, d) => {
              props.onSaveVersioned('registrationFee', null, v, d)
              setFlash(`رسوم التسجيل الجديدة ${formatMoney(v)} تسري من ${formatDateLong(d)}.`)
            }}
          />
        </div>
      )}

      {tab === 'discounts' && (
        <div className="space-y-3">
          <div className="flex justify-end"><Pending /></div>
          <VersionedRow title="خصم الإخوة" versions={st.siblingPercent} today={view.today} kind="percent"
            onSave={(v, d) => { props.onSaveVersioned('siblingPercent', null, v, d); setFlash(`خصم الإخوة ${v}% يسري من ${formatDateLong(d)}.`) }} />
          <VersionedRow title="خصم الدفع الكامل" versions={st.fullPaymentPercent} today={view.today} kind="percent"
            onSave={(v, d) => { props.onSaveVersioned('fullPaymentPercent', null, v, d); setFlash(`خصم الدفع الكامل ${v}% يسري من ${formatDateLong(d)}.`) }} />
          <MaxDiscount value={st.discretionaryMax} onSave={(v) => { props.onSetDiscretionaryMax(v); setFlash(`الحد الأعلى للخصم التقديري أصبح ${v}%.`) }} />
          <Card>
            <h3 className="text-lg font-semibold">قواعد ثابتة</h3>
            <ul className="mt-2 list-disc space-y-1 ps-5 text-ink-700">
              <li>إذا استحق الطالب أكثر من خصم يُطبَّق الأكبر فقط.</li>
              <li>الخصم على رسوم المستوى فقط، لا على رسوم التسجيل.</li>
              <li>التقسيط: قسطان، {st.firstInstallmentPercent}% عند التسجيل، والباقي بعد {st.secondDueAfterDays} يوماً من بدء المستوى.</li>
              <li>التأخر في السداد يمنع الاختبار ويحجز الشهادة. لا يُعاد أي مبلغ عند الانسحاب.</li>
            </ul>
          </Card>
        </div>
      )}

      {tab === 'grades' && <GradeRules view={view} onSave={(r) => { props.onSaveGradeRules(r); setFlash('حُفظت قواعد الدرجات. تُطبَّق على الكشوف التي لم تُعتمد بعد.') }} />}

      {tab === 'rate' && (
        <div className="space-y-3">
          <div className="flex justify-end"><Pending /></div>
          <VersionedRow title="أجر الحصة للمدرّس (ساعتان)" versions={st.sessionRate} today={view.today} kind="money"
            onSave={(v, d) => { props.onSaveVersioned('sessionRate', null, v, d); setFlash(`أجر الحصة الجديد ${formatMoney(v)} يسري من ${formatDateLong(d)}.`) }} />
          <p className="text-sm text-ink-700">يُحسب الأجر من الحصص التي سجّل المعلم حضورها فعلاً. الرواتب كاملة في المرحلة الثانية.</p>
        </div>
      )}

      {tab === 'permissions' && <Permissions view={view} onSet={(id, on, name) => { props.onSetReceiver(id, on); setFlash(on ? `مُنح ${name} صلاحية استلام الأموال.` : `سُحبت صلاحية استلام الأموال من ${name}.`) }} />}
    </div>
  )
}

function VersionedRow({ title, versions, today, kind, onSave }: { title: string; versions: Versioned<number>[]; today: string; kind: 'money' | 'percent'; onSave: (v: number, date: string) => void }) {
  const [editing, setEditing] = useState(false)
  const [valueText, setValueText] = useState('')
  const [date, setDate] = useState(addDays(today, 13))
  const [tried, setTried] = useState(false)
  const [confirm, setConfirm] = useState(false)
  const current = effectiveValue(versions, today)
  const upcoming = versions.filter((v) => v.effectiveFrom > today)
  const since = [...versions].filter((v) => v.effectiveFrom <= today).pop()?.effectiveFrom
  const show = (v: number): ReactNode => (kind === 'money' ? <Money value={v} /> : `${v}%`)

  const parsed = kind === 'money' ? dinars(Number(valueText)) : Number(valueText)
  const valueError =
    valueText === '' || !/^\d+(\.\d{1,3})?$/.test(valueText)
      ? 'اكتب القيمة بالأرقام.'
      : kind === 'percent' && (parsed < 0 || parsed > 100)
        ? 'النسبة من 0 إلى 100.'
        : null
  const dateError = !date ? 'اختر تاريخ السريان.' : date < today ? 'تاريخ السريان لا يكون في الماضي.' : null

  return (
    <Card>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-lg font-semibold">{title}</h3>
          <p className="text-ink-700">
            الحالي: <strong className="text-ink-900">{current !== undefined ? show(current) : '—'}</strong>
            {since && <span className="text-sm"> · يسري منذ {formatDateLong(since)}</span>}
          </p>
          {upcoming.map((u) => (
            <p key={u.effectiveFrom} className="mt-1"><Badge tone="info">مجدول: {show(u.value)} من {formatDateLong(u.effectiveFrom)}</Badge></p>
          ))}
        </div>
        {!editing && (
          <Button variant="secondary" size="md" icon={<PencilLine size={18} aria-hidden />} onClick={() => setEditing(true)}>تغيير</Button>
        )}
      </div>

      {editing && (
        <div className="mt-4 grid gap-4 border-t border-soft pt-4 sm:grid-cols-[1fr_1fr_auto] sm:items-start">
          <Field label={kind === 'money' ? 'القيمة الجديدة (د.ل)' : 'النسبة الجديدة (%)'} error={tried ? valueError : null}>
            {(a) => <input {...a} className="field num" dir="ltr" inputMode="decimal" value={valueText} onChange={(e) => setValueText(e.target.value.replace(/[^\d.]/g, ''))} />}
          </Field>
          <Field label="يسري من" error={tried ? dateError : null} hint="التسجيلات قبل هذا التاريخ لا تتأثر">
            {(a) => <input {...a} type="date" className="field" min={today} value={date} onChange={(e) => setDate(e.target.value)} />}
          </Field>
          <div className="flex gap-2 sm:pt-8">
            <Button size="md" onClick={() => { setTried(true); if (!valueError && !dateError) setConfirm(true) }}>حفظ التغيير</Button>
            <Button size="md" variant="secondary" onClick={() => { setEditing(false); setTried(false) }}>إلغاء</Button>
          </div>
        </div>
      )}

      {versions.length > 1 && (
        <details className="mt-3">
          <summary className="inline-flex min-h-11 cursor-pointer items-center gap-1 text-sm font-medium text-leaf-700"><History size={16} aria-hidden /> السجل ({versions.length})</summary>
          <ul className="mt-1 space-y-1 text-sm text-ink-700">
            {[...versions].reverse().map((v) => (
              <li key={v.effectiveFrom}>{show(v.value)} من {formatDateLong(v.effectiveFrom)}</li>
            ))}
          </ul>
        </details>
      )}

      <ConfirmDialog
        open={confirm}
        title={`تغيير «${title}»`}
        confirmLabel="نعم، احفظ"
        onClose={() => setConfirm(false)}
        onConfirm={() => {
          onSave(parsed, date)
          setConfirm(false)
          setEditing(false)
          setTried(false)
          setValueText('')
        }}
      >
        <p>
          القيمة الجديدة <strong>{valueError ? '' : show(parsed)}</strong> تسري من <strong>{date ? formatDateLong(date) : ''}</strong>.
        </p>
        <p>الطلاب المسجّلون قبل هذا التاريخ يبقى سعرهم كما هو.</p>
      </ConfirmDialog>
    </Card>
  )
}

function MaxDiscount({ value, onSave }: { value: number; onSave: (v: number) => void }) {
  const [text, setText] = useState(String(value))
  const n = Number(text)
  const error = !/^\d+$/.test(text) || n < 0 || n > 100 ? 'من 0 إلى 100.' : null
  return (
    <Card>
      <div className="flex flex-wrap items-end gap-3">
        <div className="flex-1">
          <Field label="الحد الأعلى للخصم التقديري (%)" hint="يمنحه المدير وحده." error={error}>
            {(a) => <input {...a} className="field num max-w-32" dir="ltr" inputMode="numeric" value={text} onChange={(e) => setText(e.target.value.replace(/\D/g, ''))} />}
          </Field>
        </div>
        <Button size="md" disabled={!!error || n === value} onClick={() => onSave(n)}>حفظ</Button>
      </div>
    </Card>
  )
}

function GradeRules({ view, onSave }: { view: SettingsView; onSave: (r: { weights: Weights; bands: Bands; passMark: number }) => void }) {
  const st = view.settings
  const [w, setW] = useState({ midterm: String(st.weights.midterm), final: String(st.weights.final), coursework: String(st.weights.coursework) })
  const [bands, setBands] = useState(st.bands.map((b) => ({ label: b.label, min: String(b.min) })))
  const [pass, setPass] = useState(String(st.passMark))
  const [confirm, setConfirm] = useState(false)
  const sum = Number(w.midterm) + Number(w.final) + Number(w.coursework)
  const sumError = sum !== 100 ? `المجموع الآن ${sum}، ويجب أن يكون 100.` : null
  const mins = bands.map((b) => Number(b.min))
  const bandsError = mins.some((m, i) => i > 0 && m >= (mins[i - 1] ?? 101)) ? 'كل تقدير يجب أن يبدأ أقل من الذي قبله.' : null
  const passError = Number(pass) !== mins[mins.length - 1] ? 'درجة النجاح يجب أن تساوي بداية «مقبول».' : null
  const overrides = Object.entries(st.weightsByProgram)

  return (
    <div className="space-y-4">
      <div className="flex justify-end"><Pending /></div>
      <Card>
        <h3 className="mb-3 text-lg font-semibold">توزيع الدرجات الافتراضي (من 100)</h3>
        <div className="grid grid-cols-3 gap-3">
          {(['midterm', 'final', 'coursework'] as const).map((k) => (
            <Field key={k} label={{ midterm: 'النصفي', final: 'النهائي', coursework: 'الأعمال والحضور' }[k]}>
              {(a) => <input {...a} className="field num" dir="ltr" inputMode="numeric" value={w[k]} onChange={(e) => setW((x) => ({ ...x, [k]: e.target.value.replace(/\D/g, '') }))} />}
            </Field>
          ))}
        </div>
        {sumError && <p className="mt-2 font-medium text-danger-700">{sumError}</p>}
        {overrides.length > 0 && (
          <p className="mt-3 text-sm text-ink-700">
            توزيع خاص: {overrides.map(([pid, x]) => `${view.programs.find((p) => p.id === pid)?.name}: ${x.midterm} / ${x.final} / ${x.coursework}`).join('، ')}. (التوزيع يختلف من دورة لأخرى.)
          </p>
        )}
      </Card>
      <Card>
        <h3 className="mb-3 text-lg font-semibold">التقديرات</h3>
        <div className="grid gap-3 sm:grid-cols-2">
          {bands.map((b, i) => (
            <Field key={b.label} label={`${b.label} — من`}>
              {(a) => (
                <input {...a} className="field num" dir="ltr" inputMode="numeric" value={b.min}
                  onChange={(e) => setBands((xs) => xs.map((x, j) => (j === i ? { ...x, min: e.target.value.replace(/\D/g, '') } : x)))} />
              )}
            </Field>
          ))}
          <Field label="درجة النجاح" error={passError}>
            {(a) => <input {...a} className="field num" dir="ltr" inputMode="numeric" value={pass} onChange={(e) => setPass(e.target.value.replace(/\D/g, ''))} />}
          </Field>
        </div>
        {bandsError && <p className="mt-2 font-medium text-danger-700">{bandsError}</p>}
      </Card>
      <Button disabled={!!(sumError || bandsError || passError)} onClick={() => setConfirm(true)}>حفظ التغيير</Button>
      <ConfirmDialog
        open={confirm}
        title="حفظ قواعد الدرجات"
        confirmLabel="نعم، احفظ"
        onClose={() => setConfirm(false)}
        onConfirm={() => {
          setConfirm(false)
          onSave({
            weights: { midterm: Number(w.midterm), final: Number(w.final), coursework: Number(w.coursework) },
            bands: bands.map((b) => ({ label: b.label, min: Number(b.min) })),
            passMark: Number(pass),
          })
        }}
      >
        <p>تُطبَّق القواعد الجديدة على الكشوف التي لم تُعتمد بعد. الكشوف المعتمدة لا تتغير.</p>
      </ConfirmDialog>
    </div>
  )
}

function Permissions({ view, onSet }: { view: SettingsView; onSet: (id: string, on: boolean, name: string) => void }) {
  const [pending, setPending] = useState<{ id: string; name: string; on: boolean } | null>(null)
  return (
    <div className="space-y-4">
      <Notice tone="info" title="صلاحية «استلام الأموال»">
        هي صلاحية تُمنح لشخص، لا دور ثابت. حالياً يملكها المدير وحده. إذا مُنحت لغيره يصبح إغلاق الصندوق اليومي بتوقيع المستلم إلزامياً.
      </Notice>
      <Card pad="none">
        <ul className="divide-y divide-soft">
          {view.staff.map((s) => {
            const isDirector = s.role === 'director'
            return (
              <li key={s.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
                <div>
                  <p className="font-semibold">{s.name}</p>
                  <p className="text-sm text-ink-700">{s.title} · دور {roleLabel(s.role)}</p>
                </div>
                {isDirector ? (
                  <Badge tone="primary" icon={<Lock size={14} aria-hidden />}>يستلم دائماً</Badge>
                ) : (
                  <label className="inline-flex min-h-11 cursor-pointer items-center gap-3">
                    <span className="font-medium">استلام الأموال</span>
                    <input
                      type="checkbox"
                      role="switch"
                      aria-label={`استلام الأموال — ${s.name}`}
                      aria-checked={s.canReceive}
                      className="peer sr-only"
                      checked={s.canReceive}
                      onChange={(e) => setPending({ id: s.id, name: s.name, on: e.target.checked })}
                    />
                    <span
                      aria-hidden
                      className="relative h-7 w-12 rounded-full bg-field transition-colors peer-checked:bg-leaf-700 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-leaf-700 after:absolute after:top-1 after:right-1 after:size-5 after:rounded-full after:bg-white after:transition-all peer-checked:after:right-6"
                    />
                  </label>
                )}
              </li>
            )
          })}
        </ul>
      </Card>
      <p className="text-sm text-ink-500">بقية الصلاحيات (التسجيل، الدرجات، الشهادات…) تُدار هنا في المرحلة 1، وكل تغيير فيها يحتاج موافقة المدير ويُسجَّل.</p>
      <ConfirmDialog
        open={!!pending}
        title={pending?.on ? 'منح صلاحية استلام الأموال' : 'سحب صلاحية استلام الأموال'}
        confirmLabel={pending?.on ? 'نعم، امنح الصلاحية' : 'نعم، اسحب الصلاحية'}
        tone={pending?.on ? 'danger' : 'primary'}
        onClose={() => setPending(null)}
        onConfirm={() => {
          if (pending) onSet(pending.id, pending.on, pending.name)
          setPending(null)
        }}
      >
        {pending?.on ? (
          <>
            <p>سيستطيع <strong>{pending.name}</strong> استلام المال وإصدار الإيصالات باسمه.</p>
            <p>ابتداءً من اليوم يصبح إغلاق الصندوق اليومي بتوقيع كل مستلم إلزامياً.</p>
          </>
        ) : (
          <p>لن يستطيع {pending?.name} استلام المال بعد الآن. الإيصالات التي أصدرها تبقى كما هي.</p>
        )}
      </ConfirmDialog>
    </div>
  )
}
