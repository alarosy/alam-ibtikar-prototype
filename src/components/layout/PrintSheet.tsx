import { useLayoutEffect, useRef, useState, type ReactNode } from 'react'

const MM_TO_PX = 96 / 25.4

/**
 * Shows a paper sheet at its real size in millimetres, scaled down to fit narrow screens.
 * When printing, the scale is removed so the sheet prints 1:1.
 */
export function PrintSheet({ widthMm, heightMm, children, className = '' }: { widthMm: number; heightMm: number; children: ReactNode; className?: string }) {
  const wrap = useRef<HTMLDivElement>(null)
  const [scale, setScale] = useState(1)
  const widthPx = widthMm * MM_TO_PX
  const heightPx = heightMm * MM_TO_PX

  useLayoutEffect(() => {
    const el = wrap.current
    if (!el) return
    const update = () => setScale(Math.min(1, el.clientWidth / widthPx))
    update()
    const ro = new ResizeObserver(update)
    ro.observe(el)
    return () => ro.disconnect()
  }, [widthPx])

  return (
    <div ref={wrap} className="print-scale w-full overflow-hidden" style={{ height: heightPx * scale }}>
      <div
        className={`print-sheet relative origin-top-right bg-white text-black shadow-dialog ${className}`}
        style={{ width: `${widthMm}mm`, height: `${heightMm}mm`, transform: `scale(${scale})` }}
      >
        {children}
      </div>
    </div>
  )
}

/** Diagonal «not valid» watermark on every printout from the prototype (D-024). */
export function DemoWatermark() {
  return (
    <div className="pointer-events-none absolute inset-0 grid place-items-center overflow-hidden" aria-hidden>
      <span className="rotate-[-24deg] text-[13mm] font-bold whitespace-nowrap text-black/[0.08]">نموذج تجريبي — غير صالح</span>
    </div>
  )
}
