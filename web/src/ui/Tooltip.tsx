import type { ReactNode } from 'react'

/** Tooltip nhẹ bằng CSS, hiện khi hover/focus. */
export function Tooltip({ label, children, side = 'top' }: { label: string; children: ReactNode; side?: 'top' | 'bottom' }) {
  return (
    <span className="group/tt relative inline-flex">
      {children}
      <span
        role="tooltip"
        className={`pointer-events-none absolute left-1/2 z-50 -translate-x-1/2 whitespace-nowrap rounded-ctl border border-line bg-surface-3 px-2 py-1 text-[11px] text-fg opacity-0 transition-opacity delay-300 group-hover/tt:opacity-100 group-focus-within/tt:opacity-100 ${side === 'top' ? 'bottom-full mb-1.5' : 'top-full mt-1.5'}`}
      >
        {label}
      </span>
    </span>
  )
}
