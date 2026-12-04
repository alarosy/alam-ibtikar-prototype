import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { Link, type LinkProps } from 'react-router'

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'onDark'
type Size = 'lg' | 'md'

const base =
  'inline-flex items-center justify-center gap-2 font-semibold transition-colors select-none disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap'
/** Primary is a lime pill with black text (15:1). Lime is never used as text on light backgrounds. */
const variants: Record<Variant, string> = {
  primary: 'rounded-full bg-lime-400 text-night-950 shadow-[0_6px_20px_-8px_rgb(200_241_53/0.9)] hover:bg-lime-300 active:brightness-95',
  secondary: 'rounded-full border border-field bg-surface text-ink-900 hover:bg-bg',
  ghost: 'rounded-full text-leaf-700 hover:bg-lime-50',
  danger: 'rounded-full bg-danger-700 text-white hover:brightness-95',
  onDark: 'rounded-full border border-white/40 text-white hover:bg-white/10',
}
const sizes: Record<Size, string> = {
  lg: 'min-h-12 px-5 text-base',
  md: 'min-h-11 px-4 text-base',
}

export const buttonClass = (variant: Variant = 'primary', size: Size = 'lg', extra = '') =>
  `${base} ${variants[variant]} ${sizes[size]} ${extra}`

interface Common {
  variant?: Variant
  size?: Size
  icon?: ReactNode
  children: ReactNode
}

export function Button({ variant, size, icon, children, className = '', type = 'button', ...rest }: Common & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button type={type} className={buttonClass(variant, size, className)} {...rest}>
      {icon}
      {children}
    </button>
  )
}

export function ButtonLink({ variant, size, icon, children, className = '', ...rest }: Common & LinkProps) {
  return (
    <Link className={buttonClass(variant, size, className)} {...rest}>
      {icon}
      {children}
    </Link>
  )
}
