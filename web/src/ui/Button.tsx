import { forwardRef, type ButtonHTMLAttributes } from 'react'
import { cx } from '../lib/format'

type Variant = 'primary' | 'ghost' | 'subtle' | 'danger'
interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant
  size?: 'sm' | 'md' | 'lg'
  icon?: boolean
}

const variants: Record<Variant, string> = {
  primary: 'btn-glow bg-accent text-accent-fg hover:bg-accent-hover',
  ghost: 'border border-line bg-transparent text-fg hover:bg-surface-2',
  subtle: 'bg-transparent text-fg-2 hover:bg-surface-2 hover:text-fg',
  danger: 'bg-danger text-[#fcfdfe] hover:opacity-90',
}

export const Button = forwardRef<HTMLButtonElement, Props>(function Button(
  { variant = 'primary', size = 'md', icon, className, type = 'button', ...rest }, ref,
) {
  const sizes = icon
    ? { sm: 'h-7 w-7', md: 'h-9 w-9', lg: 'h-11 w-11' }[size]
    : { sm: 'h-7 px-2.5 text-xs gap-1.5', md: 'h-9 px-3.5 text-sm gap-2', lg: 'h-11 px-5 text-[15px] gap-2' }[size]
  return (
    <button
      ref={ref}
      type={type}
      className={cx(
        'inline-flex shrink-0 select-none items-center justify-center whitespace-nowrap rounded-ctl font-medium transition-[background-color,color,transform] active:translate-y-px disabled:pointer-events-none disabled:opacity-45',
        variants[variant], sizes, className,
      )}
      {...rest}
    />
  )
})
