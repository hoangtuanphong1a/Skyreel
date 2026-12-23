import { cx } from '../lib/format'

export function Logo({ variant = 'full', className, size = 28 }: { variant?: 'full' | 'mark'; className?: string; size?: number }) {
  return (
    <span className={cx('inline-flex items-center gap-2', className)}>
      <img src="/brand/mark-clear.png" alt={variant === 'mark' ? 'SkyReel' : ''} width={size} height={size} className="shrink-0" />
      {variant === 'full' && <span className="text-[17px] font-bold tracking-tight text-fg">SkyReel</span>}
    </span>
  )
}
