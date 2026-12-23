import { useT } from '../i18n'
import type { ButtonHTMLAttributes } from 'react'
import { cx } from '../lib/format'

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> { active?: boolean }

export function Chip({ active, className, type = 'button', ...rest }: Props) {
  return (
    <button
      type={type}
      aria-pressed={active}
      className={cx(
        'inline-flex h-7 items-center gap-1.5 whitespace-nowrap rounded-full border px-3 text-xs font-medium transition-colors',
        active ? 'border-accent bg-accent-soft text-fg' : 'border-line text-fg-2 hover:border-line-strong hover:text-fg',
        className,
      )}
      {...rest}
    />
  )
}

export function Badge({ children, tone = 'neutral' }: { children: React.ReactNode; tone?: 'neutral' | 'accent' | 'soon' }) {
  return (
    <span
      className={cx(
        'inline-flex h-5 items-center whitespace-nowrap rounded-full px-2 text-[11px] font-medium',
        tone === 'accent' && 'bg-accent-soft text-accent',
        tone === 'neutral' && 'bg-surface-2 text-fg-2',
        tone === 'soon' && 'border border-line text-fg-3',
      )}
    >
      {children}
    </span>
  )
}

export function Soon() { const { t } = useT(); return <Badge tone="soon">{t('common.soon')}</Badge> }
