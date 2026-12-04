import { useState } from 'react'
import { AlertTriangle, CheckCircle2, Clock, Lock, MapPin, Radio } from 'lucide-react'
import { formatDayMonth, formatTime } from '../../data/logic/dates'
import type { AttendanceMark } from '../../data/types'
import type { AttendanceSheet, AttendanceView, SessionOption } from '../../data/views'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { EmptyState, Notice } from '../../components/ui/Card'
import { ConfirmDialog } from '../../components/ui/Dialog'

export interface AttendancePageProps {
  view: AttendanceView
  canEditPast: boolean
  onSelect: (sessionId: string) => void
  onSave: (sessionId: string, marks: Record<string, 'absent' | 'late' | 'excused'>) => void
}

export function AttendancePage({ view, canEditPast, onSelect, onSave }: AttendancePageProps) {
  const sheet = view.sheet
  return (
    <div className="mx-auto max-w-2xl">
      <SessionPicker view={view} onSelect={onSelect} />
      {sheet ? (
        <SheetEditor key={`${sheet.sessionId}:${sheet.recordedAt ?? ''}`} sheet={sheet} canEditPast={canEditPast} alertPercent={view.absenceAlertPercent} onSave={onSave} />
      ) : (
        <EmptyState title="لا توجد لديك حصة اليوم">يمكنك فتح حصة سابقة من القائمة أعلاه للاطلاع.</EmptyState>
      )}
    </div>
  )
}

function SessionPicker({ view, onSelect }: { view: AttendanceView; onSelect: (id: string) => void }) {
  const current = view.sheet?.sessionId
  return (
    <div className="mb-4 space-y-2">
      {view.todaySessions.length > 1 && (
        <div className="relative -mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0" role="group" aria-label="حصص اليوم">
          {view.todaySessions.map((s) => (
            <Chip key={s.id} s={s} active={s.id === current} onClick={() => onSelect(s.id)} />
          ))}
        </div>
      )}
      {view.pastSessions.length > 0 && (
        <div>
          <label htmlFor="past" className="sr-only">حصة سابقة</label>
          <select id="past" className="field" value={view.pastSessions.some((s) => s.id === current) ? current : ''} onChange={(e) => e.target.value && onSelect(e.target.value)}>
            <option value="">فتح حصة سابقة…</option>
            {view.pastSessions.map((s) => (
              <option key={s.id} value={s.id}>
                {formatDayMonth(s.date)} · {s.groupCode} · {s.recorded ? 'مسجّلة' : 'غير مسجّلة'}
              </option>
            ))}
          </select>
        </div>
      )}
    </div>
  )
}

function Chip({ s, active, onClick }: { s: SessionOption; active: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`min-h-12 shrink-0 rounded-control border px-3 text-right ${active ? 'border-leaf-700 bg-lime-50 text-leaf-800 ring-1 ring-leaf-700' : 'border-field bg-surface'}`}
    >
      <span className="block font-semibold">{s.groupCode}{s.isNow && ' · الآن'}</span>
      <span className="block text-sm text-ink-700">{s.timeText} {s.recorded ? '✓' : ''}</span>
    </button>
  )
}

const MARKS: { value: Exclude<AttendanceMark, 'present'>; label: string; on: string }[] = [
  { value: 'absent', label: 'غائب', on: 'bg-danger-700 text-white border-danger-700' },
  { value: 'late', label: 'متأخر', on: 'bg-warning-700 text-white border-warning-700' },
  { value: 'excused', label: 'بعذر', on: 'bg-info-700 text-white border-info-700' },
]

function SheetEditor({
  sheet, canEditPast, alertPercent, onSave,
}: {
  sheet: AttendanceSheet
  canEditPast: boolean
  alertPercent: number
  onSave: AttendancePageProps['onSave']
}) {
  const initial = Object.fromEntries(sheet.students.filter((s) => s.mark !== 'present').map((s) => [s.id, s.mark])) as Record<string, 'absent' | 'late' | 'excused'>
  const [marks, setMarks] = useState(initial)
  const [confirmPast, setConfirmPast] = useState(false)
  const [saved, setSaved] = useState(false)
  const locked = !sheet.isToday && !canEditPast
  const dirty = JSON.stringify(marks) !== JSON.stringify(initial)

  const toggle = (id: string, m: 'absent' | 'late' | 'excused') => {
    if (locked) return
    setSaved(false)
    setMarks((cur) => {
      const next = { ...cur }
      if (next[id] === m) delete next[id]
      else next[id] = m
      return next
    })
  }

  const counts = {
    present: sheet.students.length - Object.keys(marks).length,
    absent: Object.values(marks).filter((m) => m === 'absent').length,
    late: Object.values(marks).filter((m) => m === 'late').length,
    excused: Object.values(marks).filter((m) => m === 'excused').length,
  }

  const save = () => {
    onSave(sheet.sessionId, marks)
    setSaved(true)
  }

  return (
    <>
      <section className="dark-surface glow-dark mb-3 rounded-card p-4 text-white sm:p-5">
        <p className="flex items-center gap-1.5 text-sm font-semibold text-white/90">
          {sheet.isNow ? (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-lime-400 px-3 py-0.5 text-night-950"><Radio size={16} aria-hidden /> حصة الآن</span>
          ) : sheet.isToday ? 'حصة اليوم' : 'حصة سابقة'}
          <span className="font-normal">· {formatDayMonth(sheet.date)}</span>
        </p>
        <h1 className="mt-1 text-3xl font-extrabold text-white">{sheet.groupCode}</h1>
        <p className="text-white/90">{sheet.programName} — المستوى {sheet.level}</p>
        <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-white/90">
          <span className="inline-flex items-center gap-1 whitespace-nowrap"><Clock size={14} aria-hidden /> {sheet.timeText}</span>
          <span className="inline-flex items-center gap-1 whitespace-nowrap"><MapPin size={14} aria-hidden /> {sheet.roomName}</span>
        </p>
      </section>

      {locked && (
        <div className="mb-3">
          <Notice tone="info" icon={<Lock size={20} aria-hidden />}>تعديل حضور الأيام السابقة للمدير فقط. هذه الصفحة للاطلاع.</Notice>
        </div>
      )}
      {!locked && !sheet.recordedAt && <p className="mb-3 text-ink-700">الجميع حاضرون. المس «غائب» أو «متأخر» أو «بعذر» لمن يلزم فقط، ثم احفظ.</p>}
      {sheet.recordedAt && !saved && (
        <p className="mb-3 flex items-center gap-1.5 text-success-700"><CheckCircle2 size={18} aria-hidden /> سُجّل الحضور الساعة {formatTime(sheet.recordedAt)}. يمكنك التعديل خلال اليوم.</p>
      )}

      <ul className="space-y-2 pb-40 lg:pb-24" aria-label="قائمة الطلاب">
        {sheet.students.map((s, i) => {
          const m = marks[s.id]
          return (
            <li
              key={s.id}
              className={`flex min-h-16 items-center gap-2 rounded-card border p-2 ps-3 transition-colors ${
                m === 'absent' ? 'border-danger-700/40 bg-danger-50' : m === 'late' ? 'border-warning-700/30 bg-warning-50' : m === 'excused' ? 'border-info-700/30 bg-info-50' : 'border-soft bg-surface'
              }`}
            >
              <span className="num w-6 shrink-0 text-sm text-ink-500">{i + 1}</span>
              <div className="min-w-0 flex-1">
                <p className="text-lg leading-snug font-semibold">{s.name.split(' ').slice(0, 2).join(' ')} <span className="font-normal text-ink-700">{s.name.split(' ').slice(3).join(' ')}</span></p>
                {s.alert && (
                  <Badge tone="warning" icon={<AlertTriangle size={12} aria-hidden />}>غياب {s.absencePercent}% (الحد {alertPercent}%)</Badge>
                )}
              </div>
              <div className="flex shrink-0 gap-1" role="group" aria-label={`حالة ${s.name}`}>
                {MARKS.map((x) => (
                  <button
                    key={x.value}
                    type="button"
                    disabled={locked}
                    aria-pressed={m === x.value}
                    onClick={() => toggle(s.id, x.value)}
                    className={`h-12 min-w-12 rounded-control border px-1.5 text-sm font-bold transition-colors disabled:cursor-not-allowed ${
                      m === x.value ? x.on : 'border-field bg-surface text-ink-700 hover:bg-bg'
                    }`}
                  >
                    {x.label}
                  </button>
                ))}
              </div>
            </li>
          )
        })}
      </ul>

      {!locked && (
        <div className="fixed inset-x-0 bottom-[calc(4rem+env(safe-area-inset-bottom))] z-20 border-t border-soft bg-surface/95 px-4 py-3 shadow-dialog backdrop-blur lg:bottom-0 lg:right-64">
          <div className="mx-auto flex max-w-2xl items-center justify-between gap-3">
            <p className="text-sm leading-tight" aria-live="polite">
              <span className="font-semibold text-success-700">حاضر {counts.present}</span>
              {' · '}<span className="text-danger-700">غائب {counts.absent}</span>
              {' · '}<span className="text-warning-700">متأخر {counts.late}</span>
              {' · '}<span className="text-info-700">بعذر {counts.excused}</span>
            </p>
            {saved ? (
              <span className="flex shrink-0 items-center gap-1 font-semibold text-success-700"><CheckCircle2 size={20} aria-hidden /> حُفظ</span>
            ) : (
              <Button className="shrink-0" disabled={!!sheet.recordedAt && !dirty} onClick={() => (sheet.isToday ? save() : setConfirmPast(true))}>
                {sheet.recordedAt ? 'حفظ التعديل' : 'حفظ الحضور'}
              </Button>
            )}
          </div>
        </div>
      )}

      <ConfirmDialog
        open={confirmPast}
        title="تعديل حضور يوم سابق"
        confirmLabel="نعم، احفظ التعديل"
        onClose={() => setConfirmPast(false)}
        onConfirm={() => {
          setConfirmPast(false)
          save()
        }}
      >
        <p>أنت تعدّل حضور حصة {formatDayMonth(sheet.date)}. يُسجَّل هذا التعديل باسمك، وقد يغيّر أجر المدرّس عن الحصة.</p>
      </ConfirmDialog>
    </>
  )
}
