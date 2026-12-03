import { FlaskConical } from 'lucide-react'

/** Permanent, on every page (CLAUDE.md §6.2). */
export function DemoBanner({ dateText }: { dateText: string }) {
  return (
    <div className="no-print sticky top-0 z-40 flex h-[34px] items-center justify-center bg-demo px-4 text-center text-sm font-semibold text-demo-ink" role="note">
      <FlaskConical size={16} className="me-1.5 shrink-0" aria-hidden />
      نسخة تجريبية — بيانات وهمية
      <span className="ms-2 hidden font-normal sm:inline">· اليوم في النموذج: {dateText}</span>
    </div>
  )
}
