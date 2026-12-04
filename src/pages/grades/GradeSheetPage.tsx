import { useState } from 'react'
import { Link } from 'react-router'
import { ArrowRight, Info, Lock, PencilLine, Send, ShieldCheck } from 'lucide-react'
import { formatDateLong } from '../../data/logic/dates'
import { scoreError } from '../../data/logic/grades'
import type { Scores } from '../../data/types'
import type { GradeSheetView, SheetRowView } from '../../data/views'
import { SheetStatusBadge } from '../../components/labels'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { Card, Notice, PageHeader } from '../../components/ui/Card'
import { ConfirmDialog } from '../../components/ui/Dialog'
import { Field } from '../../components/ui/Field'

export interface GradeSheetPageProps {
  view: GradeSheetView
  canEdit: boolean
  canApprove: boolean
  canAmend: boolean
  onSetScore: (studentId: string, field: keyof Scores, value: number | null) => void
  onSubmit: () => void
  onApprove: () => void
  onAmend: (studentId: string, field: keyof Scores, value: number | null, reason: string) => void
}

const FIELDS: { key: keyof Scores; label: string; short: string }[] = [
  { key: 'midterm', label: 'النصفي', short: 'النصفي' },
  { key: 'final', label: 'النهائي', short: 'النهائي' },
  { key: 'coursework', label: 'الأعمال والحضور', short: 'الأعمال' },
]

export function GradeSheetPage({ view, canEdit, canApprove, canAmend, onSetScore, onSubmit, onApprove, onAmend }: GradeSheetPageProps) {
  const editable = canEdit && view.status === 'draft'
  const [raw, setRaw] = useState<Record<string, string>>({})
  const [dialog, setDialog] = useState<'submit' | 'approve' | 'amend' | null>(null)
  const [flash, setFlash] = useState<string | null>(null)
  const [amend, setAmend] = useState({ studentId: view.rows[0]?.studentId ?? '', field: 'final' as keyof Scores, value: '', reason: '' })
  const [amendTried, setAmendTried] = useState(false)
  const complete = view.summary.complete === view.summary.count

  const cell = (row: SheetRowView, key: keyof Scores) => {
    const k = `${row.studentId}:${key}`
    const value = raw[k] ?? (row.scores[key] === null ? '' : String(row.scores[key]))
    const max = view.weights[key]
    const parsed = value === '' ? null : Number(value)
    const error = value !== '' && !/^\d+(\.\d)?$/.test(value) ? 'اكتب رقماً' : scoreError(parsed, max)
    return { k, value, max, error }
  }

  const change = (row: SheetRowView, key: keyof Scores, text: string) => {
    const clean = text.replace(/[^\d.]/g, '')
    const k = `${row.studentId}:${key}`
    setRaw((r) => ({ ...r, [k]: clean }))
    const n = clean === '' ? null : Number(clean)
    if (clean === '' || (/^\d+(\.\d)?$/.test(clean) && scoreError(n, view.weights[key]) === null)) onSetScore(row.studentId, key, n)
  }

  const amendMax = view.weights[amend.field]
  const amendValue = amend.value === '' ? null : Number(amend.value)
  const amendError = amend.value === '' ? 'اكتب الدرجة الجديدة.' : scoreError(amendValue, amendMax)
  const reasonError = amend.reason.trim().length < 5 ? 'اكتب سبب التعديل (5 أحرف على الأقل).' : null

  const action = editable ? (
    <Button icon={<Send size={20} aria-hidden />} disabled={!complete} onClick={() => setDialog('submit')}>إرسال الكشف للمدير</Button>
  ) : canApprove && view.status === 'submitted' ? (
    <Button icon={<ShieldCheck size={20} aria-hidden />} onClick={() => setDialog('approve')}>اعتماد الكشف</Button>
  ) : canAmend && view.status === 'approved' ? (
    <Button variant="secondary" icon={<PencilLine size={20} aria-hidden />} onClick={() => setDialog('amend')}>تعديل درجة بسبب</Button>
  ) : null

  return (
    <div>
      <PageHeader
        eyebrow="الشؤون الأكاديمية"
        back={
          <Link to="/grades" className="mb-2 inline-flex items-center gap-1 font-medium text-leaf-700 hover:underline">
            <ArrowRight size={18} aria-hidden /> الدرجات
          </Link>
        }
        title={<span className="flex flex-wrap items-center gap-2">كشف درجات {view.groupCode} <SheetStatusBadge status={view.status} /></span>}
        subtitle={`${view.programName} — المستوى ${view.level} · ${view.cycleLabel} · ${view.teacherName}`}
        action={action}
      />

      <div className="mb-5 space-y-3">
        {flash && <Notice tone="success">{flash}</Notice>}
        {editable && (
          <Notice tone="info" icon={<Info size={20} aria-hidden />}>
            تُحفظ كل درجة فور كتابتها. {complete ? 'اكتملت الدرجات: أرسل الكشف للمدير.' : 'يُرسل الكشف للمدير بعد اكتمال كل الدرجات (النهائي في آخر أسبوع).'}
          </Notice>
        )}
        {view.status === 'submitted' && (
          <Notice tone="warning" icon={<Send size={20} aria-hidden />}>
            أُرسل الكشف يوم {view.submittedAt ? formatDateLong(view.submittedAt) : ''}. {canApprove ? 'راجعه ثم اعتمده.' : 'لا يُعدَّل الآن إلا بإعادته من المدير.'}
          </Notice>
        )}
        {view.status === 'approved' && (
          <Notice tone="success" icon={<Lock size={20} aria-hidden />}>
            اعتمده {view.approvedBy} يوم {view.approvedAt ? formatDateLong(view.approvedAt) : ''}. لا تُعدَّل الدرجات إلا بموافقة المدير مع ذكر السبب، ويُسجَّل كل تعديل.
          </Notice>
        )}
      </div>

      <div className={`mb-5 grid gap-3 ${view.summary.complete ? 'grid-cols-2 sm:grid-cols-5' : 'grid-cols-2'}`}>
        <Chip label="الطلاب" value={view.summary.count} />
        <Chip label="اكتملت درجاتهم" value={view.summary.complete} />
        {view.summary.complete > 0 && (
          <>
            <Chip label="الناجحون" value={view.summary.passed} />
            <Chip label="نسبة النجاح" value={`${view.summary.passRate}%`} />
            <Chip label="المتوسط" value={view.summary.average} />
          </>
        )}
      </div>

      <Card pad="none">
        {/* desktop table */}
        <div className="relative hidden overflow-x-auto md:block">
          <table className="w-full text-right">
            <thead className="border-b border-soft text-sm text-ink-700">
              <tr>
                <th className="px-4 py-3 font-medium">الطالب</th>
                <th className="px-3 py-3 font-medium">الحضور</th>
                {FIELDS.map((f) => (
                  <th key={f.key} className="px-3 py-3 font-medium">{f.label} <span className="num">/{view.weights[f.key]}</span></th>
                ))}
                <th className="px-3 py-3 font-medium">المجموع</th>
                <th className="px-3 py-3 font-medium">التقدير</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-soft">
              {view.rows.map((row) => (
                <tr key={row.studentId} className="align-top">
                  <td className="px-4 py-3">
                    <span className="font-semibold">{row.name}</span>
                    {row.blockedFromFinal && <span className="mt-1 block"><Badge tone="danger" icon={<Lock size={14} aria-hidden />}>ممنوع من الاختبار النهائي حتى السداد</Badge></span>}
                  </td>
                  <td className="num px-3 py-3 text-ink-700">{row.attendancePercent}%</td>
                  {FIELDS.map((f) => (
                    <td key={f.key} className="px-3 py-2">
                      <ScoreCell row={row} field={f.key} editable={editable} cell={cell(row, f.key)} onChange={change} label={f.label} />
                    </td>
                  ))}
                  <td className="num px-3 py-3 text-lg font-bold">{row.total ?? '—'}</td>
                  <td className="px-3 py-3">{row.label ? <Badge tone={row.passed ? 'success' : 'danger'}>{row.label}</Badge> : '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {/* phone cards */}
        <ul className="divide-y divide-soft md:hidden">
          {view.rows.map((row) => (
            <li key={row.studentId} className="p-4">
              <div className="mb-2 flex items-start justify-between gap-2">
                <div>
                  <p className="font-semibold">{row.name}</p>
                  <p className="text-sm text-ink-700">الحضور <span className="num">{row.attendancePercent}%</span></p>
                </div>
                <div className="text-left">
                  <p className="num text-lg font-bold">{row.total ?? '—'}</p>
                  {row.label && <Badge tone={row.passed ? 'success' : 'danger'}>{row.label}</Badge>}
                </div>
              </div>
              {row.blockedFromFinal && <p className="mb-2"><Badge tone="danger" icon={<Lock size={14} aria-hidden />}>ممنوع من النهائي حتى السداد</Badge></p>}
              <div className="grid grid-cols-3 gap-2">
                {FIELDS.map((f) => (
                  <div key={f.key}>
                    <p className="mb-1 text-sm whitespace-nowrap text-ink-700">{f.short} <span className="num">/{view.weights[f.key]}</span></p>
                    <ScoreCell row={row} field={f.key} editable={editable} cell={cell(row, f.key)} onChange={change} label={f.label} />
                  </div>
                ))}
              </div>
            </li>
          ))}
        </ul>
      </Card>

      {view.edits.length > 0 && (
        <Card className="mt-5">
          <h2 className="mb-3 text-lg">سجل التعديلات بعد الاعتماد</h2>
          <ul className="divide-y divide-soft text-sm">
            {view.edits.map((e, i) => (
              <li key={i} className="py-2">
                <strong>{e.studentName}</strong> · {e.field}: <span className="num">{e.from ?? '—'}</span> ← <span className="num">{e.to ?? '—'}</span> · {e.by} · {formatDateLong(e.at)}
                <span className="block text-ink-700">السبب: {e.reason}</span>
              </li>
            ))}
          </ul>
        </Card>
      )}

      <ConfirmDialog
        open={dialog === 'submit'}
        title="إرسال الكشف للمدير"
        confirmLabel="نعم، أرسل"
        onClose={() => setDialog(null)}
        onConfirm={() => {
          onSubmit()
          setDialog(null)
          setFlash('أُرسل الكشف للمدير. لا يُعدَّل بعد الآن إلا بإعادته من المدير.')
        }}
      >
        <p>بعد الإرسال لا تستطيع تعديل الدرجات إلا إذا أعاد المدير الكشف إليك.</p>
      </ConfirmDialog>

      <ConfirmDialog
        open={dialog === 'approve'}
        title="اعتماد كشف الدرجات"
        confirmLabel="اعتماد الكشف"
        onClose={() => setDialog(null)}
        onConfirm={() => {
          onApprove()
          setDialog(null)
          setFlash('اعتُمد الكشف. أصبحت شهادات الناجحين الذين سدّدوا جاهزة للإصدار.')
        }}
      >
        <p>
          {view.summary.count} طالباً · نجح {view.summary.passed} ({view.summary.passRate}%) · المتوسط {view.summary.average}.
        </p>
        <p>بعد الاعتماد لا تُعدَّل الدرجات إلا بموافقتك مع ذكر السبب، ويُسجَّل كل تعديل.</p>
      </ConfirmDialog>

      <ConfirmDialog
        open={dialog === 'amend'}
        title="تعديل درجة في كشف معتمد"
        confirmLabel="حفظ التعديل"
        tone="danger"
        onClose={() => {
          setDialog(null)
          setAmendTried(false)
        }}
        onConfirm={() => {
          setAmendTried(true)
          if (amendError || reasonError) return
          onAmend(amend.studentId, amend.field, amendValue, amend.reason)
          setDialog(null)
          setAmendTried(false)
          setAmend((a) => ({ ...a, value: '', reason: '' }))
          setFlash('حُفظ التعديل وسُجّل باسمك مع السبب.')
        }}
      >
        <div className="grid gap-4">
          <Field label="الطالب">
            {(a) => (
              <select {...a} className="field" value={amend.studentId} onChange={(e) => setAmend((x) => ({ ...x, studentId: e.target.value }))}>
                {view.rows.map((r) => <option key={r.studentId} value={r.studentId}>{r.name}</option>)}
              </select>
            )}
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="الدرجة">
              {(a) => (
                <select {...a} className="field" value={amend.field} onChange={(e) => setAmend((x) => ({ ...x, field: e.target.value as keyof Scores }))}>
                  {FIELDS.map((f) => <option key={f.key} value={f.key}>{f.label} /{view.weights[f.key]}</option>)}
                </select>
              )}
            </Field>
            <Field label="الدرجة الجديدة" error={amendTried ? amendError : null}>
              {(a) => <input {...a} className="field num" dir="ltr" inputMode="decimal" value={amend.value} onChange={(e) => setAmend((x) => ({ ...x, value: e.target.value.replace(/[^\d.]/g, '') }))} />}
            </Field>
          </div>
          <Field label="سبب التعديل" error={amendTried ? reasonError : null}>
            {(a) => <textarea {...a} rows={2} className="field" value={amend.reason} onChange={(e) => setAmend((x) => ({ ...x, reason: e.target.value }))} />}
          </Field>
        </div>
      </ConfirmDialog>
    </div>
  )
}

function ScoreCell({
  row, field, editable, cell, onChange, label,
}: {
  row: SheetRowView
  field: keyof Scores
  editable: boolean
  cell: { value: string; max: number; error: string | null }
  onChange: (row: SheetRowView, key: keyof Scores, text: string) => void
  label: string
}) {
  const blocked = field === 'final' && row.blockedFromFinal
  if (!editable || blocked) {
    return <span className={`num inline-block min-h-11 py-2 text-lg ${blocked && row.scores[field] === null ? 'text-ink-500' : ''}`}>{row.scores[field] ?? (blocked ? 'محجوب' : '—')}</span>
  }
  return (
    <div>
      <input
        aria-label={`${label} — ${row.name}`}
        aria-invalid={!!cell.error}
        className="field num w-20 text-center text-lg"
        dir="ltr"
        inputMode="decimal"
        value={cell.value}
        onChange={(e) => onChange(row, field, e.target.value)}
      />
      {cell.error && <p className="mt-1 text-sm font-medium text-danger-700">{cell.error}</p>}
    </div>
  )
}

function Chip({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="rounded-card bg-surface p-3 shadow-card">
      <p className="text-sm text-ink-700">{label}</p>
      <p className="num text-xl font-bold">{value}</p>
    </div>
  )
}
