import { useId, type ReactNode } from 'react'

/** Label above, hint below, plain-language error in red — the input gets the id via render prop. */
export function Field({
  label,
  hint,
  error,
  optional,
  children,
}: {
  label: ReactNode
  hint?: ReactNode
  error?: string | null
  optional?: boolean
  children: (props: { id: string; 'aria-invalid': boolean; 'aria-describedby': string | undefined }) => ReactNode
}) {
  const id = useId()
  const describedBy = [hint ? `${id}-hint` : '', error ? `${id}-err` : ''].filter(Boolean).join(' ') || undefined
  return (
    <div>
      <label htmlFor={id} className="field-label mb-1.5 block font-medium text-ink-900">
        {label}
        {optional && <span className="field-hint ms-1 text-sm font-normal text-ink-500">(اختياري)</span>}
      </label>
      {children({ id, 'aria-invalid': !!error, 'aria-describedby': describedBy })}
      {hint && !error && (
        <p id={`${id}-hint`} className="field-hint mt-1 text-sm text-ink-500">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-err`} className="field-error mt-1 text-sm font-medium text-danger-700">
          {error}
        </p>
      )}
    </div>
  )
}

/** Big segmented choice for 2–4 options (gender, payment plan, method…). */
export function Choice<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string
  value: T
  options: { value: T; label: ReactNode; hint?: ReactNode }[]
  onChange: (v: T) => void
}) {
  const name = useId()
  return (
    <fieldset>
      <legend className="mb-1.5 font-medium">{label}</legend>
      <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(auto-fit, minmax(${options.length > 2 ? 140 : 160}px, 1fr))` }}>
        {options.map((o) => (
          <label
            key={o.value}
            className={`flex min-h-12 cursor-pointer flex-col justify-center rounded-control border px-4 py-2 transition-colors has-focus-visible:outline-2 has-focus-visible:outline-leaf-700 ${
              value === o.value ? 'border-leaf-700 bg-lime-50 text-leaf-800 ring-1 ring-leaf-700' : 'border-field bg-surface hover:bg-bg'
            }`}
          >
            <input type="radio" name={name} className="sr-only" checked={value === o.value} onChange={() => onChange(o.value)} />
            <span className="font-semibold">{o.label}</span>
            {o.hint && <span className="text-sm text-ink-700">{o.hint}</span>}
          </label>
        ))}
      </div>
    </fieldset>
  )
}
