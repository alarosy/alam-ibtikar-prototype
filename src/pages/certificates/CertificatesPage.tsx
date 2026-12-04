import { useState } from 'react'
import { Link } from 'react-router'
import { Award, Lock, Printer } from 'lucide-react'
import { formatDateShort } from '../../data/logic/dates'
import type { CertificateCandidate, CertificatesView } from '../../data/views'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { Card, EmptyState, PageHeader } from '../../components/ui/Card'
import { ConfirmDialog } from '../../components/ui/Dialog'
import { Ltr, Money, Tabs } from '../../components/ui/Misc'

export interface CertificatesPageProps {
  view: CertificatesView
  onIssue: (c: CertificateCandidate) => void
}

type Tab = 'eligible' | 'withheld' | 'issued'

export function CertificatesPage({ view, onIssue }: CertificatesPageProps) {
  const [tab, setTab] = useState<Tab>('eligible')
  const [confirm, setConfirm] = useState<CertificateCandidate | null>(null)

  return (
    <div>
      <PageHeader
        eyebrow="الشؤون الأكاديمية" title="الشهادات" subtitle="تُصدر الشهادة لمن نجح في كشف معتمد وسدّد كامل المبلغ. عليها رقم تسلسلي ورمز QR للتحقق." />
      <Tabs<Tab>
        label="أقسام الشهادات"
        value={tab}
        onChange={setTab}
        tabs={[
          { value: 'eligible', label: `جاهزة للإصدار (${view.eligible.length})` },
          { value: 'withheld', label: `محجوزة (${view.withheld.length})` },
          { value: 'issued', label: `الصادرة (${view.issued.length})` },
        ]}
      />

      {tab === 'eligible' && (
        <Card>
          {view.eligible.length === 0 ? (
            <EmptyState title="لا توجد شهادات جاهزة">تظهر هنا بعد اعتماد كشف الدرجات.</EmptyState>
          ) : (
            <ul className="divide-y divide-soft">
              {view.eligible.map((c) => (
                <li key={`${c.studentId}-${c.groupId}`} className="flex flex-wrap items-center justify-between gap-3 py-3">
                  <div>
                    <Link to={`/students/${c.studentId}`} className="font-semibold hover:text-leaf-700 hover:underline">{c.name}</Link>
                    <p className="text-sm text-ink-700">{c.programName} — المستوى {c.level} · {c.groupCode} · المجموع <span className="num">{c.total}</span> · {c.label}</p>
                  </div>
                  <Button size="md" icon={<Printer size={18} aria-hidden />} onClick={() => setConfirm(c)}>إصدار وطباعة</Button>
                </li>
              ))}
            </ul>
          )}
        </Card>
      )}

      {tab === 'withheld' && (
        <Card>
          {view.withheld.length === 0 ? (
            <EmptyState title="لا توجد شهادات محجوزة" />
          ) : (
            <ul className="divide-y divide-soft">
              {view.withheld.map((c) => (
                <li key={`${c.studentId}-${c.groupId}`} className="flex flex-wrap items-center justify-between gap-3 py-3">
                  <div>
                    <Link to={`/students/${c.studentId}`} className="font-semibold hover:text-leaf-700 hover:underline">{c.name}</Link>
                    <p className="text-sm text-ink-700">{c.programName} — المستوى {c.level} · {c.groupCode} · {c.label}</p>
                  </div>
                  <Badge tone="danger" icon={<Lock size={14} aria-hidden />}>محجوزة: عليه <Money value={c.overdue} /></Badge>
                </li>
              ))}
            </ul>
          )}
        </Card>
      )}

      {tab === 'issued' && (
        <Card pad="none">
          <div className="relative overflow-x-auto">
            <table className="w-full min-w-[640px] text-right">
              <thead className="border-b border-soft text-sm text-ink-700">
                <tr>
                  <th className="px-4 py-3 font-medium">الرقم التسلسلي</th>
                  <th className="px-4 py-3 font-medium">الطالب</th>
                  <th className="px-4 py-3 font-medium">الدورة</th>
                  <th className="px-4 py-3 font-medium">التاريخ</th>
                  <th className="px-4 py-3 font-medium">الحالة</th>
                  <th className="px-4 py-3"><span className="sr-only">إجراءات</span></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-soft">
                {view.issued.map(({ certificate: c, studentName, programName }) => (
                  <tr key={c.serial}>
                    <td className="px-4 py-2"><Ltr>{c.serial}</Ltr></td>
                    <td className="px-4 py-2">{studentName}</td>
                    <td className="px-4 py-2">{programName} — م{c.level}</td>
                    <td className="px-4 py-2"><Ltr>{formatDateShort(c.issuedAt)}</Ltr></td>
                    <td className="px-4 py-2">{c.status === 'valid' ? <Badge tone="success">صالحة</Badge> : <Badge tone="danger">ملغاة</Badge>}</td>
                    <td className="px-4 py-2">
                      <span className="flex gap-3">
                        <Link className="inline-flex min-h-11 items-center text-leaf-700 hover:underline" to={`/certificates/${c.serial}`}>معاينة</Link>
                        <Link className="inline-flex min-h-11 items-center text-leaf-700 hover:underline" to={`/verify/${c.serial}`}>التحقق</Link>
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      <ConfirmDialog
        open={!!confirm}
        title="إصدار شهادة"
        confirmLabel="إصدار وفتح المعاينة"
        onClose={() => setConfirm(null)}
        onConfirm={() => {
          if (confirm) onIssue(confirm)
          setConfirm(null)
        }}
      >
        <p className="flex items-center gap-2"><Award size={20} className="text-warning-700" aria-hidden /> {confirm?.name} — {confirm?.programName}، المستوى {confirm?.level}</p>
        <p>سيصدر للشهادة رقم تسلسلي جديد لا يُحذف. إن طُبعت خطأً تُلغى ويصدر غيرها، وتبقى الملغاة ظاهرة في صفحة التحقق.</p>
      </ConfirmDialog>
    </div>
  )
}
