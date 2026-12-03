import { AlertTriangle, Check, Clock, Lock, Pause, Send, X } from 'lucide-react'
import type { ReceiptStatus, SheetStatus, StudentStatus } from '../data/types'
import { Badge, type Tone } from './ui/Badge'

const STUDENT: Record<StudentStatus, { label: string; tone: Tone }> = {
  pending: { label: 'مسجّل مبدئياً', tone: 'warning' },
  active: { label: 'نشط', tone: 'success' },
  frozen: { label: 'مجمّد', tone: 'info' },
  withdrawn: { label: 'منسحب', tone: 'neutral' },
  transferred: { label: 'منقول', tone: 'info' },
  completed: { label: 'أنهى الدورة', tone: 'primary' },
  dismissed: { label: 'مفصول', tone: 'danger' },
}
export const studentStatusLabel = (s: StudentStatus) => STUDENT[s].label
export const STUDENT_STATUSES = Object.keys(STUDENT) as StudentStatus[]

export function StudentStatusBadge({ status }: { status: StudentStatus }) {
  const s = STUDENT[status]
  return <Badge tone={s.tone}>{s.label}</Badge>
}

export function SheetStatusBadge({ status }: { status: SheetStatus }) {
  if (status === 'approved') return <Badge tone="success" icon={<Lock size={14} aria-hidden />}>معتمد</Badge>
  if (status === 'submitted') return <Badge tone="warning" icon={<Send size={14} aria-hidden />}>بانتظار اعتماد المدير</Badge>
  return <Badge tone="neutral">مسودة</Badge>
}

export function ReceiptStatusBadge({ status, kind }: { status: ReceiptStatus; kind: 'payment' | 'reversal' }) {
  if (kind === 'reversal') return <Badge tone="danger" icon={<X size={14} aria-hidden />}>قيد عكسي</Badge>
  if (status === 'cancelled') return <Badge tone="neutral" icon={<X size={14} aria-hidden />}>ملغى</Badge>
  if (status === 'cancel_requested') return <Badge tone="warning" icon={<Clock size={14} aria-hidden />}>طلب إلغاء</Badge>
  return <Badge tone="success" icon={<Check size={14} aria-hidden />}>صالح</Badge>
}

export function OverdueBadge() {
  return <Badge tone="danger" icon={<AlertTriangle size={14} aria-hidden />}>متأخر في الدفع</Badge>
}

export function FrozenBadge() {
  return <Badge tone="info" icon={<Pause size={14} aria-hidden />}>مجمّد</Badge>
}

export const METHOD_LABEL = { cash: 'نقداً', transfer: 'تحويل مصرفي' } as const
