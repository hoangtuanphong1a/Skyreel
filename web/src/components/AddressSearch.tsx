import { MagnifyingGlass, MapPin, SpinnerGap } from '@phosphor-icons/react'
import { forwardRef, useEffect, useId, useRef, useState } from 'react'
import { searchPlaces, type PlaceResult } from '../api/geo'
import { DEMO_CENTER } from '../api/seed'
import { cx } from '../lib/format'
import { useT } from '../i18n'

interface Props {
  onPick: (r: PlaceResult) => void
  value?: PlaceResult | null
  label?: string
  placeholder?: string
  className?: string
  /** gọn: không nhãn, không viền (đặt trong ô soạn) */
  bare?: boolean
  initialQuery?: string
}

export const DEMO_PLACE: PlaceResult = { name: 'Long Thành', address: 'Long Thành, Đồng Nai (vị trí demo)', center: DEMO_CENTER }

/** Ô tìm địa chỉ (Nominatim), gợi ý khi gõ, báo lỗi ngay dưới ô. */
export const AddressSearch = forwardRef<HTMLInputElement, Props>(function AddressSearch(
  { onPick, value, label, placeholder, className, bare, initialQuery }, ref,
) {
  const { t, tc } = useT()
  const [q, setQ] = useState(value?.address ?? initialQuery ?? '')
  const [items, setItems] = useState<PlaceResult[]>([])
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [active, setActive] = useState(-1)
  const id = useId()
  const reqId = useRef(0)
  const skip = useRef(false)

  useEffect(() => {
    if (skip.current) { skip.current = false; return }
    const query = q.trim()
    if (query.length < 2) { setItems([]); setBusy(false); return }
    const my = ++reqId.current
    setBusy(true)
    const timer = setTimeout(async () => {
      try {
        const r = await searchPlaces(query)
        if (my !== reqId.current) return
        setItems(r); setError(''); setOpen(true); setActive(r.length ? 0 : -1)
      } catch (e) {
        if (my !== reqId.current) return
        setItems([]); setError(e instanceof Error ? tc(e.message) : t('address.fail'))
      } finally {
        if (my === reqId.current) setBusy(false)
      }
    }, 400)
    return () => clearTimeout(timer)
  }, [q])

  const pick = (r: PlaceResult) => {
    skip.current = true
    setQ(r.address); setOpen(false); setItems([]); setError('')
    onPick(r)
  }

  return (
    <div className={cx('relative flex flex-col gap-1.5', className)}>
      <label htmlFor={id} className={bare ? 'sr-only' : 'text-sm font-medium text-fg'}>{label ?? t('address.label')}</label>
      <div className="relative">
        {bare ? <MapPin size={16} weight="fill" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-accent" /> : <MagnifyingGlass size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-fg-3" />}
        <input
          ref={ref}
          id={id}
          role="combobox"
          aria-expanded={open && items.length > 0}
          aria-controls={id + '-list'}
          aria-autocomplete="list"
          aria-invalid={!!error}
          value={q}
          placeholder={placeholder ?? t('address.ph')}
          onChange={(e) => { setQ(e.target.value); setError('') }}
          onFocus={() => items.length && setOpen(true)}
          onBlur={() => setTimeout(() => setOpen(false), 150)}
          onKeyDown={(e) => {
            if (e.key === 'ArrowDown') { e.preventDefault(); setActive((a) => Math.min(items.length - 1, a + 1)) }
            if (e.key === 'ArrowUp') { e.preventDefault(); setActive((a) => Math.max(0, a - 1)) }
            if (e.key === 'Enter' && open && items[active]) { e.preventDefault(); pick(items[active]) }
            if (e.key === 'Escape') setOpen(false)
          }}
          className={cx(
            'w-full text-sm text-fg placeholder:text-fg-3 focus:outline-none',
            bare ? 'h-9 rounded-ctl bg-transparent pl-9 pr-9 hover:bg-surface-2 focus:bg-surface-2' : 'h-10 rounded-ctl border bg-surface pl-9 pr-9 focus:border-accent',
            !bare && (error ? 'border-danger' : 'border-line'),
          )}
        />
        {busy && <SpinnerGap size={16} className="absolute right-3 top-1/2 -translate-y-1/2 animate-spin text-fg-3" aria-label={t('address.searching')} />}
      </div>
      {open && items.length > 0 && (
        <ul id={id + '-list'} role="listbox" className="absolute top-full z-40 mt-1 max-h-72 w-full overflow-auto rounded-card border border-line bg-surface p-1 shadow-pop">
          {items.map((r, i) => (
            <li
              key={r.address + i}
              role="option"
              aria-selected={i === active}
              onPointerDown={(e) => { e.preventDefault(); pick(r) }}
              onPointerEnter={() => setActive(i)}
              className={cx('flex cursor-pointer gap-2 rounded-ctl px-2.5 py-2 text-sm', i === active && 'bg-surface-2')}
            >
              <MapPin size={16} className="mt-0.5 shrink-0 text-accent" />
              <span className="min-w-0"><span className="block truncate font-medium">{r.name}</span><span className="block truncate text-xs text-fg-3">{r.address}</span></span>
            </li>
          ))}
        </ul>
      )}
      {error ? (
        <p className="text-xs text-danger">
          {error}.{' '}
          <button type="button" className="font-medium text-accent underline underline-offset-2" onClick={() => pick(DEMO_PLACE)}>{t('address.useDemo')}</button>
        </p>
      ) : open && !busy && q.trim().length >= 2 && items.length === 0 ? (
        <p className="text-xs text-fg-3">{t('address.notFound')}</p>
      ) : null}
    </div>
  )
})
