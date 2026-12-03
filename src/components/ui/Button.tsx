import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { Link, type LinkProps } from 'react-router'

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger'
type Size = 'lg' | 'md'

const base =
  'inline-flex items-center justify-center gap-2 rounded-control font-semibold transition-colors select-none disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap'
const variants: Record<Variant, string> = {
  primary: 'bg-primary-600 text-white hover:bg-primary-700 active:bg-primary-800',
  secondary: 'border border-field bg-surface text-ink-900 hover:bg-bg',
  ghost: 'text-primary-700 hover:bg-primary-50',
  danger: 'bg-danger-700 text-white hover:brightness-95',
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
