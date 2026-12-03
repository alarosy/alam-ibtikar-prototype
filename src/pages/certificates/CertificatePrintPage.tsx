import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { ArrowRight, Printer } from 'lucide-react'
import QRCode from 'qrcode'
import { formatDateLong } from '../../data/logic/dates'
import type { CertificateView } from '../../data/views'
import { DemoWatermark, PrintSheet } from '../../components/layout/PrintSheet'
import { LogoMark } from '../../components/layout/Logo'
import { Button } from '../../components/ui/Button'
import { Card, Notice } from '../../components/ui/Card'
import { Ltr } from '../../components/ui/Misc'

export interface CertificatePrintPageProps {
  view: CertificateView
  verifyUrl: string
}

/**
 * The paper is pre-printed (border, title, logo, fixed wording). The system prints only the data,
 * at fixed positions in millimetres. «Show the paper» draws the pre-printed parts on screen only.
 */
export function CertificatePrintPage({ view, verifyUrl }: CertificatePrintPageProps) {
  const [showPaper, setShowPaper] = useState(true)
  const [top, setTop] = useState(0)
  const [right, setRight] = useState(0)
  const [qr, setQr] = useState('')
  const c = view.certificate
  const revoked = c.status === 'revoked'

  useEffect(() => {
    let alive = true
    QRCode.toString(verifyUrl, { type: 'svg', margin: 0, errorCorrectionLevel: 'M' }).then(
      (svg) => alive && setQr(`data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`),
    )
    return () => {
      alive = false
    }
  }, [verifyUrl])

  return (
    <div className="page-certificate">
      <div className="no-print mb-5">
        <Link to="/certificates" className="mb-1 inline-flex items-center gap-1 font-medium text-primary-700 hover:underline">
          <ArrowRight size={18} aria-hidden /> الشهادات
        </Link>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h1 className="text-2xl">شهادة رقم <Ltr>{c.serial}</Ltr></h1>
          <Button onClick={() => window.print()} disabled={revoked} icon={<Printer size={20} aria-hidden />}>طباعة على الورق الجاهز</Button>
        </div>
      </div>

      {revoked && (
        <div className="no-print mb-5">
          <Notice tone="danger" title="هذه الشهادة ملغاة ولا تُطبع">{c.revokeReason}</Notice>
        </div>
      )}

      <Card className="no-print mb-5">
        <div className="flex flex-wrap items-end gap-5">
          <label className="inline-flex min-h-11 cursor-pointer items-center gap-2">
            <input type="checkbox" className="size-5 accent-primary-600" checked={showPaper} onChange={(e) => setShowPaper(e.target.checked)} />
            إظهار الورقة المطبوعة مسبقاً (للمعاينة فقط، لا تُطبع)
          </label>
          <MmInput label="إزاحة لأسفل (مم)" value={top} onChange={setTop} />
          <MmInput label="إزاحة لليسار (مم)" value={right} onChange={setRight} />
        </div>
        <p className="mt-2 text-sm text-ink-500">إذا خرجت البيانات عن أماكنها في الورق الحقيقي، عدّل الإزاحة مرة واحدة وتُحفظ للطابعة.</p>
      </Card>

      <PrintSheet widthMm={297} heightMm={210}>
        {showPaper && <PrePrinted />}
        <DemoWatermark />
        <div className="absolute inset-0" style={{ transform: `translate(${-right}mm, ${top}mm)` }}>
          <p className="absolute inset-x-0 top-[86mm] text-center text-[24pt] font-bold">{view.studentName}</p>
          <p className="absolute inset-x-0 top-[109mm] text-center text-[16pt] font-semibold">
            دورة {view.programName} — المستوى {c.level}
          </p>
          <p className="absolute inset-x-0 top-[124mm] text-center text-[14pt]">
            بتقدير <strong>{c.label}</strong> ومجموع <span className="num">{c.total}</span> من 100
          </p>
          <p className="absolute inset-x-0 top-[137mm] text-center text-[12pt]">وذلك في {formatDateLong(view.completedOn)}</p>
          <div className="absolute bottom-[22mm] left-[24mm] text-center">
            {qr ? <img src={qr} alt={`رمز التحقق من الشهادة ${c.serial}`} className="size-[26mm]" /> : <div className="size-[26mm]" />}
            <p className="mt-[1.5mm] text-[8pt]">الرقم: <Ltr>{c.serial}</Ltr></p>
          </div>
          <p className="absolute right-[40mm] bottom-[26mm] w-[70mm] text-center text-[12pt] font-semibold">{view.directorName}</p>
          {revoked && (
            <div className="absolute inset-0 grid place-items-center">
              <p className="rotate-[-12deg] rounded border-[1.2mm] border-red-700 px-[8mm] text-[36pt] font-bold text-red-700">ملغاة</p>
            </div>
          )}
        </div>
      </PrintSheet>
    </div>
  )
}

/** What the printing house already put on the paper. Hidden when printing. */
function PrePrinted() {
  return (
    <div className="no-print absolute inset-0" aria-hidden>
      <div className="absolute inset-[8mm] rounded-[3mm] border-[1.5mm] border-double border-[#B7791F]" />
      <div className="absolute inset-[12mm] rounded-[2mm] border border-[#0B6B7A]/40" />
      <div className="absolute inset-x-0 top-[20mm] flex flex-col items-center">
        <LogoMark size={70} />
        <p className="mt-[3mm] text-[18pt] font-bold text-[#07464F]">معهد عالم الابتكار</p>
        <p className="text-[10pt] text-[#3B4754]">معهد خاص مرخّص — سبها</p>
      </div>
      <p className="absolute inset-x-0 top-[58mm] text-center text-[30pt] font-bold text-[#B7791F]">شهادة اجتياز</p>
      <p className="absolute inset-x-0 top-[76mm] text-center text-[13pt] text-[#3B4754]">يشهد معهد عالم الابتكار بأن الطالب/ة</p>
      <p className="absolute inset-x-0 top-[100mm] text-center text-[13pt] text-[#3B4754]">قد اجتاز/ت بنجاح</p>
      <div className="absolute right-[40mm] bottom-[34mm] w-[70mm] border-b border-[#3B4754]/60 text-center text-[10pt] text-[#3B4754]">مدير المعهد</div>
      <div className="absolute bottom-[22mm] left-[110mm] grid size-[30mm] place-items-center rounded-full border border-dashed border-[#3B4754]/50 text-[9pt] text-[#3B4754]/70">ختم المعهد</div>
    </div>
  )
}

function MmInput({ label, value, onChange }: { label: string; value: number; onChange: (v: number) => void }) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-medium">{label}</span>
      <input type="number" step={0.5} min={-15} max={15} className="field num w-28" dir="ltr" value={value} onChange={(e) => onChange(Number(e.target.value) || 0)} />
    </label>
  )
}
