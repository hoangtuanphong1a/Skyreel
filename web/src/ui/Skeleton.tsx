import { cx } from '../lib/format'
export function Skeleton({ className }: { className?: string }) {
  return <div className={cx('animate-pulse rounded-ctl bg-surface-2', className)} />
}
