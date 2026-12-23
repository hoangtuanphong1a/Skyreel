import { cx } from '../lib/format'

export function Logo({ variant = 'full', className, size = 28 }: { variant?: 'full' | 'mark'; className?: string; size?: number }) {
  return (
    // flex (không inline-flex): tránh khoảng chân chữ làm cả cụm bị đẩy lệch lên trong thẻ <a>
    <span className={cx('flex items-center gap-2', className)}>
      <img src="/brand/mark-clear.png" alt={variant === 'mark' ? 'SkyReel' : ''} width={size} height={size} className="block shrink-0" />
      {variant === 'full' && <span className="text-[17px] font-bold leading-none tracking-tight text-fg">SkyReel</span>}
    </span>
  )
}
