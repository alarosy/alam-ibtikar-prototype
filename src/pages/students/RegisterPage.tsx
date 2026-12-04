import { useMemo, useState, type ReactNode } from 'react'
import { Link } from 'react-router'
import { ArrowLeft, ArrowRight, Camera, CheckCircle2, Info, Printer, Search, Sparkles, UserPlus } from 'lucide-react'
import { ageOn, formatDateLong } from '../../data/logic/dates'
import { dinars, formatMoney } from '../../data/logic/money'
import { DISCOUNT_LABELS, quote, type Quote } from '../../data/logic/pricing'
import type { Gender, PaymentMethod } from '../../data/types'
import type { GroupOption, PaymentInput, RegistrationInput, RegistrationOptions } from '../../data/views'
import { Badge } from '../../components/ui/Badge'
import { Button, ButtonLink } from '../../components/ui/Button'
import { Card, Notice, PageHeader } from '../../components/ui/Card'
import { ConfirmDialog } from '../../components/ui/Dialog'
import { Choice, Field } from '../../components/ui/Field'
import { Meter, Money, Stepper } from '../../components/ui/Misc'

export interface RegisterPageProps {
  options: RegistrationOptions
  /** holds `payments.receive` → the wizard continues to the first payment and the receipt */
  canReceive: boolean
  canGiveDiscretionary: boolean
  onRegister: (input: RegistrationInput) => { studentId: string; enrollmentId: string }
  onReceive: (input: PaymentInput) => { receiptNo: string }
}

interface Person {
  name: string
  gender: Gender
  birthDate: string
  nationalId: string
  phone: string
  guardianPhone: string
  qualification: string
}

const EMPTY: Person = { name: '', gender: 'f', birthDate: '', nationalId: '', phone: '', guardianPhone: '', qualification: 'شهادة ثانوية' }
const SAMPLE: Person = {
  name: 'سلمى محمد علي الزين', gender: 'f', birthDate: '2004-05-17', nationalId: '220040000999', phone: '0900000999', guardianPhone: '', qualification: 'شهادة ثانوية',
}
const QUALIFICATIONS = ['شهادة إعدادية', 'شهادة ثانوية', 'دبلوم متوسط', 'بكالوريوس', 'أخرى']

function personErrors(p: Person, today: string) {
  const e: Partial<Record<keyof Person, string>> = {}
  if (p.name.trim().split(/\s+/).filter(Boolean).length < 4) e.name = 'اكتب الاسم الرباعي: الاسم، واسم الأب، والجد، واللقب.'
  if (!p.birthDate) e.birthDate = 'اختر تاريخ الميلاد.'
  else if (ageOn(p.birthDate, today) < 14) e.birthDate = 'تأكد من تاريخ الميلاد: العمر أقل من 14 سنة.'
  if (!/^\d{12}$/.test(p.nationalId)) e.nationalId = 'الرقم الوطني 12 رقماً بالضبط.'
  if (!/^09\d{8}$/.test(p.phone)) e.phone = 'اكتب رقم الهاتف بعشرة أرقام يبدأ بـ 09.'
  if (p.guardianPhone && !/^09\d{8}$/.test(p.guardianPhone)) e.guardianPhone = 'رقم ولي الأمر عشرة أرقام يبدأ بـ 09.'
  return e
}

export function RegisterPage({ options, canReceive, canGiveDiscretionary, onRegister, onReceive }: RegisterPageProps) {
  const steps = canReceive
    ? ['البيانات', 'الدورة', 'السداد', 'الدفعة الأولى', 'الإيصال']
    : ['البيانات', 'الدورة', 'السداد', 'المراجعة']
  const [step, setStep] = useState(0)
  const [showErrors, setShowErrors] = useState(false)

  const [person, setPerson] = useState<Person>(EMPTY)
  const [programId, setProgramId] = useState<string | null>(null)
  const [level, setLevel] = useState('1')
  const [groupId, setGroupId] = useState<string | null>(null)
  const [hasSibling, setHasSibling] = useState<'no' | 'yes'>('no')
  const [siblingQuery, setSiblingQuery] = useState('')
  const [siblingId, setSiblingId] = useState<string | null>(null)
  const [plan, setPlan] = useState<'installments' | 'full'>('installments')
  const [payer, setPayer] = useState<'student' | 'sponsor'>('student')
  const [sponsorId, setSponsorId] = useState(options.sponsors[0]?.id ?? '')
  const [discretionary, setDiscretionary] = useState('')
  const [amountText, setAmountText] = useState('')
  const [method, setMethod] = useState<PaymentMethod>('cash')
  const [transferRef, setTransferRef] = useState('')
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [done, setDone] = useState<{ studentId: string; receiptNo: string | null } | null>(null)

  const set = <K extends keyof Person>(k: K, v: Person[K]) => setPerson((p) => ({ ...p, [k]: v }))
  const errors = personErrors(person, options.today)
  const age = person.birthDate ? ageOn(person.birthDate, options.today) : null

  const groups = options.groups.filter((g) => g.programId === programId && String(g.level) === level)
  const group = options.groups.find((g) => g.id === groupId) ?? null
  const fee = options.programs.find((p) => p.program.id === programId)?.fee ?? 0
  const discretionaryPct = discretionary === '' ? null : Number(discretionary)
  const discretionaryError =
    discretionaryPct !== null && (!Number.isFinite(discretionaryPct) || discretionaryPct < 0 || discretionaryPct > options.discretionaryMax)
      ? `الخصم التقديري من 0 إلى ${options.discretionaryMax}%.`
      : null

  const q: Quote | null = useMemo(() => {
    if (!group || discretionaryError) return null
    return quote({
      levelFee: fee,
      registrationFee: options.registrationFee,
      payInFull: plan === 'full',
      siblingPercent: hasSibling === 'yes' && siblingId ? options.siblingPercent : null,
      fullPaymentPercent: options.fullPaymentPercent,
      discretionaryPercent: canGiveDiscretionary ? discretionaryPct : null,
      discretionaryMax: options.discretionaryMax,
      firstInstallmentPercent: options.firstInstallmentPercent,
      secondDueAfterDays: options.secondDueAfterDays,
      today: options.today,
      levelStart: group.startDate,
    })
  }, [group, fee, plan, hasSibling, siblingId, discretionaryPct, discretionaryError, canGiveDiscretionary, options])

  const firstDue = q?.installments[0]?.amount ?? 0
  const amount = amountText === '' ? firstDue : dinars(Number(amountText))
  const amountError =
    amountText !== '' && (!/^\d+(\.\d{1,3})?$/.test(amountText) || amount <= 0)
      ? 'اكتب المبلغ بالأرقام، مثل 175 أو 162.500'
      : q && amount > q.total
        ? `المبلغ أكبر من الإجمالي (${formatMoney(q.total)}).`
        : null
  const transferError = method === 'transfer' && transferRef.trim().length < 3 ? 'اكتب رقم الحوالة أو مرجعها.' : null

  const siblingMatches =
    siblingQuery.trim().length >= 2
      ? options.students.filter((s) => s.name.includes(siblingQuery.trim()) || s.id.includes(siblingQuery.trim())).slice(0, 5)
      : []
  const sibling = options.students.find((s) => s.id === siblingId)

  const stepValid = [
    Object.keys(errors).length === 0,
    !!group && (hasSibling === 'no' || !!siblingId),
    !!q,
    canReceive ? !!q && !amountError && !transferError : true,
  ]

  const next = () => {
    if (!stepValid[step]) {
      setShowErrors(true)
      return
    }
    setShowErrors(false)
    setStep((s) => s + 1)
    window.scrollTo({ top: 0 })
  }
  const back = () => {
    setShowErrors(false)
    setStep((s) => Math.max(0, s - 1))
  }

  const input = (): RegistrationInput => ({
    name: person.name.trim().replace(/\s+/g, ' '),
    gender: person.gender,
    birthDate: person.birthDate,
    nationalId: person.nationalId,
    phone: person.phone,
    guardianPhone: person.guardianPhone || null,
    qualification: person.qualification,
    groupId: groupId ?? '',
    siblingId: hasSibling === 'yes' ? siblingId : null,
    payInFull: plan === 'full',
    discretionaryPercent: canGiveDiscretionary ? discretionaryPct : null,
    payerSponsorId: payer === 'sponsor' ? sponsorId : null,
  })

  const finish = () => {
    setConfirmOpen(false)
    const r = onRegister(input())
    let receiptNo: string | null = null
    if (canReceive) {
      receiptNo = onReceive({ enrollmentId: r.enrollmentId, amount, method, transferRef: method === 'transfer' ? transferRef.trim() : null }).receiptNo
    }
    setDone({ studentId: r.studentId, receiptNo })
    setStep(steps.length - 1)
    window.scrollTo({ top: 0 })
  }

  const err = (k: keyof Person) => (showErrors ? (errors[k] ?? null) : null)
  const payerName = payer === 'sponsor' ? (options.sponsors.find((s) => s.id === sponsorId)?.name ?? '') : person.name

  return (
    <div>
      <PageHeader
        eyebrow="التسجيل"
        title="تسجيل طالب جديد"
        subtitle={canReceive ? 'من البيانات حتى طباعة الإيصال، في خطوات قصيرة.' : 'تسجّل الطالب مبدئياً، ويستلم المدير الدفعة الأولى.'}
      />
      <Stepper steps={steps} current={step} />

      {/* ── Step 1: the student ── */}
      {step === 0 && (
        <Card>
          <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-xl">بيانات الطالب</h2>
            <Button variant="ghost" size="md" icon={<Sparkles size={18} aria-hidden />} onClick={() => setPerson(SAMPLE)}>
              تعبئة ببيانات تجريبية
            </Button>
          </div>
          <div className="grid gap-5 md:grid-cols-[1fr_180px]">
            <div className="grid gap-5 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <Field label="الاسم الرباعي" hint="كما في البطاقة الشخصية" error={err('name')}>
                  {(a) => <input {...a} className="field" value={person.name} onChange={(e) => set('name', e.target.value)} autoComplete="off" />}
                </Field>
              </div>
              <div className="sm:col-span-2">
                <Choice
                  label="الجنس"
                  value={person.gender}
                  onChange={(v) => set('gender', v)}
                  options={[
                    { value: 'f', label: 'أنثى' },
                    { value: 'm', label: 'ذكر' },
                  ]}
                />
              </div>
              <Field label="تاريخ الميلاد" error={err('birthDate')} hint={age !== null ? `العمر: ${age} سنة` : undefined}>
                {(a) => <input {...a} type="date" className="field" value={person.birthDate} max={options.today} onChange={(e) => set('birthDate', e.target.value)} />}
              </Field>
              <Field label="الرقم الوطني" error={err('nationalId')} hint="12 رقماً">
                {(a) => (
                  <input {...a} className="field num" dir="ltr" inputMode="numeric" maxLength={12} value={person.nationalId}
                    onChange={(e) => set('nationalId', e.target.value.replace(/\D/g, ''))} />
                )}
              </Field>
              <Field label="هاتف الطالب" error={err('phone')} hint="مثال: 0910000000">
                {(a) => (
                  <input {...a} className="field num" dir="ltr" inputMode="tel" maxLength={10} value={person.phone}
                    onChange={(e) => set('phone', e.target.value.replace(/\D/g, ''))} />
                )}
              </Field>
              <Field label="المؤهل الدراسي">
                {(a) => (
                  <select {...a} className="field" value={person.qualification} onChange={(e) => set('qualification', e.target.value)}>
                    {QUALIFICATIONS.map((x) => <option key={x}>{x}</option>)}
                  </select>
                )}
              </Field>
              {(age === null || age < 18) && (
                <Field label="هاتف ولي الأمر" optional error={err('guardianPhone')} hint="للطلبة دون 18 سنة">
                  {(a) => (
                    <input {...a} className="field num" dir="ltr" inputMode="tel" maxLength={10} value={person.guardianPhone}
                      onChange={(e) => set('guardianPhone', e.target.value.replace(/\D/g, ''))} />
                  )}
                </Field>
              )}
            </div>
            <div>
              <p className="mb-1.5 font-medium">الصورة الشخصية</p>
              <div className="grid aspect-[3/4] place-items-center rounded-card border-2 border-dashed border-field bg-bg text-center text-ink-500">
                <div>
                  <Camera size={32} className="mx-auto mb-2" aria-hidden />
                  <p className="text-sm">التقاط أو رفع صورة</p>
                  <p className="mt-1 px-2 text-sm">(لا تُرفع صور في النموذج)</p>
                </div>
              </div>
            </div>
          </div>
        </Card>
      )}

      {/* ── Step 2: program, level, group ── */}
      {step === 1 && (
        <div className="space-y-5">
          <Card>
            <h2 className="mb-4 text-xl">اختر الدورة</h2>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {options.programs.map(({ program, fee: f }) => (
                <button
                  key={program.id}
                  type="button"
                  onClick={() => {
                    setProgramId(program.id)
                    setGroupId(null)
                  }}
                  aria-pressed={programId === program.id}
                  className={`min-h-20 rounded-card border p-4 text-right transition-colors ${
                    programId === program.id ? 'border-leaf-700 bg-lime-50 ring-1 ring-leaf-700' : 'border-field bg-surface hover:bg-bg'
                  }`}
                >
                  <span className="block font-semibold">{program.name}</span>
                  <span className="mt-1 flex items-center justify-between text-sm text-ink-700">
                    <span>قسم {program.department}</span>
                    <span>المستوى: <Money value={f} /></span>
                  </span>
                </button>
              ))}
            </div>
          </Card>

          {programId && (
            <Card>
              <Choice
                label="المستوى"
                value={level}
                onChange={(v) => {
                  setLevel(v)
                  setGroupId(null)
                }}
                options={['1', '2', '3', '4'].map((l) => ({ value: l, label: `المستوى ${l}` }))}
              />
              <p className="mt-2 text-sm text-ink-500">الطالب الجديد يبدأ من المستوى 1، أو من المستوى الذي يحدده اختبار تحديد المستوى (مجاني).</p>

              <h3 className="mt-6 mb-3 text-lg">المجموعات المتاحة</h3>
              {groups.length === 0 ? (
                <Notice tone="info" icon={<Info size={20} aria-hidden />} title="لا توجد مجموعة مفتوحة لهذا المستوى الآن">
                  قائمة الانتظار تأتي في مرحلة لاحقة.
                </Notice>
              ) : (
                <div className="grid gap-3 md:grid-cols-2">
                  {groups.map((g) => (
                    <GroupCard key={g.id} g={g} selected={groupId === g.id} onSelect={() => setGroupId(g.id)} />
                  ))}
                </div>
              )}
              {showErrors && !group && <p className="mt-3 font-medium text-danger-700">اختر مجموعة للمتابعة.</p>}
            </Card>
          )}
          {showErrors && !programId && <p className="font-medium text-danger-700">اختر الدورة أولاً.</p>}

          <Card>
            <Choice
              label="هل للطالب أخ أو أخت يدرس في المعهد الآن؟"
              value={hasSibling}
              onChange={(v) => {
                setHasSibling(v)
                if (v === 'no') setSiblingId(null)
              }}
              options={[
                { value: 'no', label: 'لا' },
                { value: 'yes', label: 'نعم', hint: `خصم الإخوة ${options.siblingPercent}%` },
              ]}
            />
            {hasSibling === 'yes' && (
              <div className="mt-4">
                {sibling ? (
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-control bg-success-50 p-3">
                    <span>
                      <CheckCircle2 size={18} className="me-1 inline text-success-700" aria-hidden />
                      {sibling.name} <span className="num text-ink-700">({sibling.id})</span>
                    </span>
                    <Button variant="ghost" size="md" onClick={() => setSiblingId(null)}>تغيير</Button>
                  </div>
                ) : (
                  <Field label="ابحث عن الأخ أو الأخت بالاسم أو رقم القيد" error={showErrors ? 'اختر الأخ أو الأخت من النتائج.' : null}>
                    {(a) => (
                      <div>
                        <div className="relative">
                          <Search size={18} className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-ink-500" aria-hidden />
                          <input {...a} className="field ps-10" value={siblingQuery} onChange={(e) => setSiblingQuery(e.target.value)} placeholder="اكتب حرفين على الأقل" />
                        </div>
                        {siblingMatches.length > 0 && (
                          <ul className="mt-2 divide-y divide-soft rounded-control border border-soft">
                            {siblingMatches.map((s) => (
                              <li key={s.id}>
                                <button type="button" className="flex min-h-12 w-full items-center justify-between px-3 text-right hover:bg-bg" onClick={() => setSiblingId(s.id)}>
                                  <span>{s.name}</span>
                                  <span className="num text-sm text-ink-500">{s.id}</span>
                                </button>
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    )}
                  </Field>
                )}
              </div>
            )}
          </Card>
        </div>
      )}

      {/* ── Step 3: discount and installments ── */}
      {step === 2 && group && (
        <div className="grid gap-5 lg:grid-cols-[1fr_360px]">
          <Card className="space-y-6">
            <Choice
              label="طريقة السداد"
              value={plan}
              onChange={setPlan}
              options={[
                { value: 'installments', label: 'قسطان', hint: `${options.firstInstallmentPercent}% الآن والباقي بعد أسبوعين من بدء المستوى` },
                { value: 'full', label: 'دفع المبلغ كاملاً', hint: `خصم ${options.fullPaymentPercent}%` },
              ]}
            />
            <Choice
              label="من يدفع؟"
              value={payer}
              onChange={setPayer}
              options={[
                { value: 'student', label: 'الطالب' },
                { value: 'sponsor', label: 'جهة راعية' },
              ]}
            />
            {payer === 'sponsor' && (
              <Field label="الجهة الراعية" hint="يصدر الإيصال باسم الجهة ومعه اسم الطالب.">
                {(a) => (
                  <select {...a} className="field" value={sponsorId} onChange={(e) => setSponsorId(e.target.value)}>
                    {options.sponsors.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                  </select>
                )}
              </Field>
            )}
            {canGiveDiscretionary ? (
              <Field label="خصم تقديري (%)" optional error={discretionaryError} hint={`للمدير فقط، من 0 إلى ${options.discretionaryMax}%.`}>
                {(a) => (
                  <input {...a} className="field num max-w-40" dir="ltr" inputMode="numeric" value={discretionary}
                    onChange={(e) => setDiscretionary(e.target.value.replace(/[^\d]/g, ''))} />
                )}
              </Field>
            ) : (
              <Notice tone="info" icon={<Info size={20} aria-hidden />}>الخصم التقديري يمنحه المدير فقط.</Notice>
            )}
            <p className="text-sm text-ink-700">
              إذا استحق الطالب أكثر من خصم يُطبَّق الأكبر فقط. رسوم التسجيل لا يشملها الخصم.
            </p>
          </Card>
          {q && <QuoteCard q={q} group={group} />}
        </div>
      )}

      {/* ── Step 4: first payment (director) or review (reception) ── */}
      {step === 3 && group && q && !done && (
        <div className="grid gap-5 lg:grid-cols-[1fr_360px]">
          {canReceive ? (
            <Card className="space-y-5">
              <h2 className="text-xl">استلام الدفعة الأولى</h2>
              <Field
                label="المبلغ المستلم (د.ل)"
                error={amountError}
                hint={<>المطلوب الآن: <Money value={firstDue} />. يمكن استلام مبلغ أكبر.</>}
              >
                {(a) => (
                  <input {...a} className="field num max-w-56 text-lg" dir="ltr" inputMode="decimal" placeholder={formatMoney(firstDue, { currency: false })}
                    value={amountText} onChange={(e) => setAmountText(e.target.value.replace(/[^\d.]/g, ''))} />
                )}
              </Field>
              <Choice
                label="طريقة الدفع"
                value={method}
                onChange={setMethod}
                options={[
                  { value: 'cash', label: 'نقداً' },
                  { value: 'transfer', label: 'تحويل مصرفي' },
                ]}
              />
              {method === 'transfer' && (
                <Field label="رقم الحوالة" error={showErrors ? transferError : null}>
                  {(a) => <input {...a} className="field num" dir="ltr" value={transferRef} onChange={(e) => setTransferRef(e.target.value)} />}
                </Field>
              )}
              <p className="text-sm text-ink-700">يصدر الإيصال باسم: <strong>{payerName}</strong>.</p>
            </Card>
          ) : (
            <Card className="space-y-4">
              <h2 className="text-xl">مراجعة قبل الحفظ</h2>
              <dl className="grid gap-3 sm:grid-cols-2">
                <Item label="الطالب" value={person.name} />
                <Item label="الهاتف" value={<span className="num" dir="ltr">{person.phone}</span>} />
                <Item label="الدورة" value={`${options.programs.find((p) => p.program.id === programId)?.program.name} — المستوى ${level}`} />
                <Item label="المجموعة" value={`${group.code} · ${group.scheduleText}`} />
                <Item label="الدافع" value={payerName} />
                <Item label="طريقة السداد" value={plan === 'full' ? 'المبلغ كاملاً' : 'قسطان'} />
              </dl>
              <Notice tone="warning" icon={<Info size={20} aria-hidden />} title="الاستلام عند المدير">
                بعد الحفظ يصبح الطالب «مسجّلاً مبدئياً»، ويظهر عند المدير في «استلام الدفعات» ليستلم <Money value={firstDue} /> ويطبع الإيصال.
              </Notice>
            </Card>
          )}
          <QuoteCard q={q} group={group} />
        </div>
      )}

      {/* ── Done ── */}
      {done && (
        <Card className="text-center">
          <CheckCircle2 size={56} className="mx-auto text-success-700" aria-hidden />
          {done.receiptNo ? (
            <>
              <h2 className="mt-3 text-2xl">تم التسجيل واستلام الدفعة</h2>
              <p className="mt-2 text-ink-700">
                رقم القيد <strong className="num">{done.studentId}</strong> · الإيصال رقم <strong className="num">{done.receiptNo}</strong>
              </p>
            </>
          ) : (
            <>
              <h2 className="mt-3 text-2xl">سُجّل الطالب مبدئياً</h2>
              <p className="mt-2 text-ink-700">
                رقم القيد <strong className="num">{done.studentId}</strong>. وجّه الطالب إلى المدير لاستلام <Money value={firstDue} />.
              </p>
            </>
          )}
          <div className="mt-6 flex flex-wrap justify-center gap-2">
            {done.receiptNo && (
              <ButtonLink to={`/receipts/${done.receiptNo}`} icon={<Printer size={20} aria-hidden />}>
                طباعة الإيصال
              </ButtonLink>
            )}
            <ButtonLink to={`/students/${done.studentId}`} variant="secondary">فتح ملف الطالب</ButtonLink>
            <Button
              variant="ghost"
              icon={<UserPlus size={20} aria-hidden />}
              onClick={() => {
                setDone(null)
                setPerson(EMPTY)
                setGroupId(null)
                setProgramId(null)
                setAmountText('')
                setStep(0)
              }}
            >
              تسجيل طالب آخر
            </Button>
          </div>
        </Card>
      )}

      {/* ── Navigation ── */}
      {!done && (
        <div className="sticky bottom-20 z-10 mt-6 flex items-center justify-between gap-3 rounded-card bg-surface/95 p-3 shadow-card backdrop-blur lg:bottom-4">
          {step > 0 ? (
            <Button variant="secondary" onClick={back} icon={<ArrowRight size={20} aria-hidden />}>السابق</Button>
          ) : (
            <Link to="/students" className="px-2 font-medium text-leaf-700 hover:underline">إلغاء</Link>
          )}
          {step < 3 && (
            <Button onClick={next} icon={<ArrowLeft size={20} aria-hidden />} className="flex-row-reverse">
              التالي
            </Button>
          )}
          {step === 3 && (
            <Button
              onClick={() => {
                if (!stepValid[3]) {
                  setShowErrors(true)
                  return
                }
                setConfirmOpen(true)
              }}
            >
              {canReceive ? 'استلام المبلغ وإصدار الإيصال' : 'حفظ التسجيل'}
            </Button>
          )}
        </div>
      )}

      <ConfirmDialog
        open={confirmOpen}
        title={canReceive ? 'تأكيد استلام المبلغ' : 'تأكيد حفظ التسجيل'}
        confirmLabel={canReceive ? 'نعم، استلمت المبلغ' : 'نعم، احفظ'}
        onConfirm={finish}
        onClose={() => setConfirmOpen(false)}
      >
        {canReceive ? (
          <>
            <p>
              سيصدر إيصال باسم <strong>{payerName}</strong> بمبلغ <strong><Money value={amount} /></strong> ({method === 'cash' ? 'نقداً' : 'تحويل مصرفي'}).
            </p>
            <p>الإيصال لا يُحذف بعد إصداره. إن حدث خطأ يُلغى بقيد عكسي بموافقتك مع ذكر السبب.</p>
          </>
        ) : (
          <p>سيُحفظ الطالب «مسجّلاً مبدئياً» في مجموعة {group?.code}، ولا يُعدّ مسجّلاً نهائياً حتى يستلم المدير الدفعة الأولى.</p>
        )}
      </ConfirmDialog>
    </div>
  )
}

function Item({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div>
      <dt className="text-sm text-ink-500">{label}</dt>
      <dd className="font-medium">{value}</dd>
    </div>
  )
}

function GroupCard({ g, selected, onSelect }: { g: GroupOption; selected: boolean; onSelect: () => void }) {
  const full = g.enrolled >= g.capacity
  const needs = Math.max(0, g.minSize - g.enrolled)
  return (
    <button
      type="button"
      disabled={full}
      onClick={onSelect}
      aria-pressed={selected}
      className={`rounded-card border p-4 text-right transition-colors disabled:cursor-not-allowed disabled:bg-bg disabled:opacity-70 ${
        selected ? 'border-leaf-700 bg-lime-50 ring-1 ring-leaf-700' : 'border-field bg-surface hover:bg-bg'
      }`}
    >
      <span className="flex items-center justify-between gap-2">
        <span className="text-lg font-bold">{g.code}</span>
        {full ? <Badge tone="neutral">مكتملة</Badge> : needs > 0 ? <Badge tone="warning">تحتاج {needs} لتُفتح</Badge> : <Badge tone="success">متاحة</Badge>}
      </span>
      <span className="mt-1 block text-ink-700">{g.scheduleText}</span>
      <span className="block text-sm text-ink-700">
        {g.branchName}{g.roomName ? ` · ${g.roomName}` : ''} · المدرّس: {g.teacherName}
      </span>
      <span className="block text-sm text-ink-700">تبدأ {formatDateLong(g.startDate)}</span>
      <span className="mt-3 flex items-center gap-3">
        <Meter value={g.enrolled} max={g.capacity} label={`الامتلاء ${g.enrolled} من ${g.capacity}`} tone={full ? 'danger' : 'primary'} />
        <span className="num shrink-0 text-sm text-ink-700">{g.enrolled} من {g.capacity}</span>
      </span>
    </button>
  )
}

function QuoteCard({ q, group }: { q: Quote; group: GroupOption }) {
  return (
    <Card className="h-fit lg:sticky lg:top-28">
      <h2 className="mb-3 text-lg">ملخص المبلغ</h2>
      <p className="mb-3 text-sm text-ink-700">مجموعة {group.code} · تبدأ {formatDateLong(group.startDate)}</p>
      <dl className="space-y-2">
        <Row label="رسوم المستوى" value={<Money value={q.levelFee} />} />
        {q.discount && <Row label={`${DISCOUNT_LABELS[q.discount.kind]} (${q.discount.percent}%)`} value={<Money value={-q.discount.amount} className="text-success-700" />} />}
        <Row label="رسوم التسجيل" value={<Money value={q.registrationFee} />} />
        <div className="border-t border-soft pt-2">
          <Row label={<strong>الإجمالي</strong>} value={<strong><Money value={q.total} /></strong>} />
        </div>
      </dl>
      <h3 className="mt-5 mb-2 font-semibold">{q.installments.length === 1 ? 'يُدفع مرة واحدة' : 'الأقساط'}</h3>
      <ul className="space-y-2">
        {q.installments.map((i) => (
          <li key={i.no} className="flex items-center justify-between rounded-control bg-bg px-3 py-2">
            <span>
              {q.installments.length === 1 ? 'الآن' : i.no === 1 ? 'القسط الأول — الآن' : `القسط الثاني — حتى ${formatDateLong(i.dueDate)}`}
            </span>
            <Money value={i.amount} className="font-semibold" />
          </li>
        ))}
      </ul>
      <p className="mt-3 text-sm text-ink-500">السعر يُثبَّت اليوم ولا يتغير إن تغيّرت الأسعار لاحقاً.</p>
    </Card>
  )
}

function Row({ label, value }: { label: ReactNode; value: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <dt>{label}</dt>
      <dd>{value}</dd>
    </div>
  )
}
