import { X } from '@phosphor-icons/react'
import { useEffect, useRef, type ReactNode } from 'react'
import { cx } from '../lib/format'
import { Button } from './Button'
import { useT } from '../i18n'

interface Props {
  open: boolean
  onClose: () => void
  title: string
  children: ReactNode
  footer?: ReactNode
  width?: 'sm' | 'md' | 'lg'
}

export function Dialog({ open, onClose, title, children, footer, width = 'md' }: Props) {
  const box = useRef<HTMLDivElement>(null)
  const { t } = useT()
  useEffect(() => {
    if (!open) return
    const prev = document.activeElement as HTMLElement | null
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    document.addEventListener('keydown', onKey)
    const first = box.current?.querySelector<HTMLElement>('input, textarea, button:not([data-close])')
    first?.focus()
    return () => { document.removeEventListener('keydown', onKey); prev?.focus?.() }
  }, [open, onClose])
  if (!open) return null
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-[rgb(3_4_94/0.28)] backdrop-blur-[2px]" onClick={onClose} />
      <div
        ref={box}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={cx(
          'relative w-full rounded-card border border-line bg-surface text-fg shadow-pop',
          { sm: 'max-w-sm', md: 'max-w-lg', lg: 'max-w-2xl' }[width],
        )}
      >
        <div className="flex items-center justify-between px-5 pt-4 pb-2">
          <h2 className="text-base font-semibold">{title}</h2>
          <Button data-close variant="subtle" size="sm" icon aria-label={t('common.close')} onClick={onClose}><X size={16} /></Button>
        </div>
        <div className="px-5 pb-4 text-sm text-fg-2">{children}</div>
        {footer && <div className="flex justify-end gap-2 border-t border-line px-5 py-3">{footer}</div>}
      </div>
    </div>
  )
}
