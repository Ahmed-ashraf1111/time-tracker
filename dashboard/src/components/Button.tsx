import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { Loader } from './Loader'

type Variant = 'primary' | 'ghost' | 'danger'

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant
  loading?: boolean
  icon?: ReactNode
}

const base =
  'relative inline-flex items-center justify-center gap-2 rounded-md px-5 py-2.5 text-[15px] font-semibold ' +
  'transition-all duration-200 active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-50 ' +
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan'

const variants: Record<Variant, string> = {
  primary:
    'text-white bg-linear-to-br from-primary to-violet shadow-[0_4px_18px_rgba(99,102,241,0.45)] ' +
    'hover:shadow-[0_6px_26px_rgba(139,92,246,0.6)] hover:brightness-110',
  ghost: 'text-text bg-surface-strong border border-border hover:border-border-strong hover:bg-white/15',
  danger:
    'text-white bg-linear-to-br from-danger to-[#fb7185] shadow-[0_4px_18px_rgba(244,63,94,0.4)] ' +
    'hover:shadow-[0_6px_26px_rgba(244,63,94,0.55)] hover:brightness-110',
}

export function Button({ variant = 'primary', loading = false, icon, children, className = '', disabled, ...rest }: ButtonProps) {
  return (
    <button
      {...rest}
      disabled={disabled || loading}
      className={`${base} ${variants[variant]} ${className}`}
    >
      {loading ? <Loader size={20} /> : icon}
      <span>{children}</span>
    </button>
  )
}