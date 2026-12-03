import { useEffect, useRef, type ReactNode } from 'react'
import { Button } from './Button'

/**
 * Confirmation before anything risky. Built on the native <dialog>, which traps focus and closes on Esc.
 */
export function ConfirmDialog({
  open,
  title,
  children,
  confirmLabel,
  cancelLabel = 'تراجع',
  tone = 'primary',
  confirmDisabled,
  onConfirm,
  onClose,
}: {
  open: boolean
  title: string
  children: ReactNode
  confirmLabel: string
  cancelLabel?: string
  tone?: 'primary' | 'danger'
  confirmDisabled?: boolean
  onConfirm: () => void
  onClose: () => void
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const d = ref.current
    if (!d) return
    if (open && !d.open) d.showModal()
    if (!open && d.open) d.close()
  }, [open])

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onCancel={onClose}
      className="m-auto w-[min(32rem,calc(100vw-2rem))] rounded-card bg-surface p-0 text-ink-900 shadow-dialog"
      aria-labelledby="dialog-title"
    >
      {open && (
        <div className="p-6">
          <h2 id="dialog-title" className="text-xl">
            {title}
          </h2>
          <div className="mt-3 space-y-3 text-ink-700">{children}</div>
          <div className="mt-6 flex flex-wrap-reverse justify-end gap-2">
            <Button variant="secondary" onClick={onClose}>
              {cancelLabel}
            </Button>
            <Button variant={tone === 'danger' ? 'danger' : 'primary'} onClick={onConfirm} disabled={confirmDisabled}>
              {confirmLabel}
            </Button>
          </div>
        </div>
      )}
    </dialog>
  )
}
