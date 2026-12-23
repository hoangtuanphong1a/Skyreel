import type { ReactNode } from 'react'
import { cx } from '../lib/format'

interface Props { icon: ReactNode; title: string; hint?: string; action?: ReactNode; className?: string }

export function EmptyState({ icon, title, hint, action, className }: Props) {
  return (
    <div className={cx('contour-bg flex flex-col items-center justify-center rounded-card border border-dashed border-line px-6 py-14 text-center', className)}>
      <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-accent-soft text-accent">{icon}</div>
      <p className="font-semibold text-fg">{title}</p>
      {hint && <p className="mt-1 max-w-sm text-sm text-fg-2">{hint}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}
