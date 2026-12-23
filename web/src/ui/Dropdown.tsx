import { CaretDown, Check } from '@phosphor-icons/react'
import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { cx } from '../lib/format'

export interface DropdownOption<T> { value: T; label: string; icon?: ReactNode; hint?: string }

interface Props<T> {
  value: T
  options: DropdownOption<T>[]
  onChange: (v: T) => void
  /** nhãn cho trình đọc màn hình; hiện bên trái nếu showLabel */
  label: string
  showLabel?: boolean
  size?: 'sm' | 'md'
  className?: string
  align?: 'left' | 'right'
  disabled?: boolean
}

/** Dropdown tự làm theo theme, thay cho <select> gốc. */
export function Dropdown<T extends string | number>({
  value, options, onChange, label, showLabel, size = 'md', className, align = 'left', disabled,
}: Props<T>) {
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)
  const root = useRef<HTMLDivElement>(null)
  const listId = useId()
  const current = options.find((o) => o.value === value)

  useEffect(() => {
    if (!open) return
    const onDoc = (e: PointerEvent) => {
      if (root.current && !root.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('pointerdown', onDoc)
    return () => document.removeEventListener('pointerdown', onDoc)
  }, [open])

  const openMenu = () => {
    setActive(Math.max(0, options.findIndex((o) => o.value === value)))
    setOpen(true)
  }
  const choose = (i: number) => {
    setOpen(false)
    if (options[i] && options[i].value !== value) onChange(options[i].value)
  }

  const onKey = (e: React.KeyboardEvent) => {
    if (!open) {
      if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(e.key)) { e.preventDefault(); openMenu() }
      return
    }
    if (e.key === 'ArrowDown') { e.preventDefault(); setActive((a) => Math.min(options.length - 1, a + 1)) }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive((a) => Math.max(0, a - 1)) }
    else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); choose(active) }
    else if (e.key === 'Escape' || e.key === 'Tab') { setOpen(false) }
  }

  return (
    <div ref={root} className={cx('relative inline-flex', className)}>
      <button
        type="button"
        disabled={disabled}
        aria-label={showLabel ? undefined : `${label}: ${current?.label ?? ''}`}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        onClick={() => (open ? setOpen(false) : openMenu())}
        onKeyDown={onKey}
        className={cx(
          'inline-flex w-full items-center justify-between gap-2 rounded-ctl border border-line bg-surface text-fg transition-colors hover:border-line-strong disabled:opacity-50',
          size === 'sm' ? 'h-7 px-2 text-xs' : 'h-9 px-3 text-sm',
        )}
      >
        {showLabel && <span className="text-fg-3">{label}</span>}
        <span className="flex min-w-0 items-center gap-1.5 truncate">
          {current?.icon}
          {current?.label}
        </span>
        <CaretDown size={size === 'sm' ? 12 : 14} className={cx('shrink-0 text-fg-3 transition-transform', open && 'rotate-180')} />
      </button>
      {open && (
        <ul
          id={listId}
          role="listbox"
          aria-label={label}
          className={cx(
            'absolute top-full z-40 mt-1 max-h-72 min-w-full overflow-auto rounded-card border border-line bg-surface p-1 shadow-pop',
            align === 'right' ? 'right-0' : 'left-0',
          )}
        >
          {options.map((o, i) => (
            <li
              key={String(o.value)}
              role="option"
              aria-selected={o.value === value}
              onPointerEnter={() => setActive(i)}
              onClick={() => choose(i)}
              className={cx(
                'flex cursor-pointer items-center gap-2 whitespace-nowrap rounded-ctl px-2.5 py-1.5 text-sm',
                i === active ? 'bg-surface-2' : '',
              )}
            >
              {o.icon}
              <span className="flex-1">
                {o.label}
                {o.hint && <span className="block text-xs text-fg-3">{o.hint}</span>}
              </span>
              {o.value === value && <Check size={14} className="text-accent" />}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
