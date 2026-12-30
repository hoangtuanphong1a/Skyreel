import { useEffect, useId, useState, type ReactNode } from 'react'
import { useT } from '../../i18n'
import { cx } from '../../lib/format'
import { useEditor } from '../store'
import { findItem, MIN_DUR, projectDuration, type ItemRef } from '../timeline'

export function Section({ title, aside, children }: { title?: string; aside?: ReactNode; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-2 border-b border-line px-3 py-3 last:border-b-0">
      {title && <h3 className="flex items-center justify-between text-[11.5px] font-semibold text-fg">{title}{aside}</h3>}
      {children}
    </section>
  )
}

export function Head({ icon, title, sub }: { icon: ReactNode; title: string; sub?: string }) {
  return (
    <div className="flex items-center gap-2 px-3 pt-3">
      <span className="grid size-7 shrink-0 place-items-center rounded-ctl bg-surface-3 text-accent">{icon}</span>
      <div className="flex min-w-0 flex-col leading-tight">
        <b className="truncate text-[13px] font-semibold text-fg">{title}</b>
        {sub && <small className="truncate text-[11px] text-fg-3">{sub}</small>}
      </div>
    </div>
  )
}

const label = 'w-[88px] shrink-0 text-xs text-fg-2'
const box = 'h-7 min-w-0 rounded-ctl border border-line bg-bg px-2 text-xs text-fg outline-none focus:border-accent'

/** Ô chữ: sửa tự do, ghi vào store khi rời ô hoặc Enter (một bước undo). */
export function TextField({ label: name, value, onCommit, placeholder }: { label: string; value: string; onCommit(v: string): void; placeholder?: string }) {
  const id = useId()
  const [draft, setDraft] = useState(value)
  useEffect(() => setDraft(value), [value])
  const commit = () => { if (draft !== value) onCommit(draft) }
  return (
    <div className="flex items-center gap-2">
      <label htmlFor={id} className={label}>{name}</label>
      <input id={id} value={draft} placeholder={placeholder} onChange={(e) => setDraft(e.target.value)} onBlur={commit}
        onKeyDown={(e) => { if (e.key === 'Enter') commit(); if (e.key === 'Escape') setDraft(value) }}
        className={cx(box, 'flex-1')} />
    </div>
  )
}

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v))
const roundTo = (v: number, step: number) => { const d = (String(step).split('.')[1] ?? '').length; return Number(v.toFixed(d)) }

/** Số có thanh trượt + ô nhập. Thanh trượt xem trước tại chỗ, ghi khi thả tay. */
export function NumField({ label: name, value, min, max, step = 1, unit, onCommit, onLive, slider = true }: {
  label: string; value: number; min: number; max: number; step?: number; unit?: string; onCommit(v: number): void; /** giá trị khi đang kéo, null khi thả */ onLive?(v: number | null): void; slider?: boolean
}) {
  const id = useId()
  const [draft, setDraft] = useState(String(roundTo(value, step)))
  const [slide, setSlide] = useState<number | null>(null)
  useEffect(() => setDraft(String(roundTo(value, step))), [value, step])
  const commit = (raw: string | number) => {
    const n = typeof raw === 'number' ? raw : Number(String(raw).replace(',', '.'))
    if (!Number.isFinite(n)) { setDraft(String(roundTo(value, step))); return }
    const v = roundTo(clamp(n, min, max), step)
    setDraft(String(v))
    if (Math.abs(v - value) > 1e-9) onCommit(v)
  }
  const endSlide = () => { if (slide !== null) { commit(slide); setSlide(null); onLive?.(null) } }
  return (
    <div className="flex items-center gap-2">
      <label htmlFor={id} className={label}>{name}</label>
      {slider && (
        <input type="range" aria-hidden tabIndex={-1} min={min} max={max} step={step} value={slide ?? value}
          onChange={(e) => { const v = Number(e.target.value); setSlide(v); setDraft(String(v)); onLive?.(v) }}
          onPointerUp={endSlide} onKeyUp={endSlide} onBlur={endSlide}
          className="min-w-0 flex-1 accent-[var(--accent)]" />
      )}
      <span className={cx('flex items-center gap-1', !slider && 'flex-1')}>
        <input id={id} type="number" min={min} max={max} step={step} value={draft}
          onChange={(e) => setDraft(e.target.value)} onBlur={() => commit(draft)}
          onKeyDown={(e) => { if (e.key === 'Enter') commit(draft) }}
          className={cx(box, 'w-[68px] text-right tabular-nums', !slider && 'flex-1')} />
        {unit && <span className="w-5 text-[11px] text-fg-3">{unit}</span>}
      </span>
    </div>
  )
}

export interface SegOption<T> { value: T; label: string; icon?: ReactNode }

export function Segmented<T extends string>({ label: name, value, options, onChange, cols }: { label: string; value: T; options: SegOption<T>[]; onChange(v: T): void; cols?: number }) {
  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-xs text-fg-2">{name}</span>
      <div role="radiogroup" aria-label={name} style={{ gridTemplateColumns: `repeat(${cols ?? options.length}, minmax(0, 1fr))` }} className="grid gap-1">
        {options.map((o) => (
          <button key={o.value} type="button" role="radio" aria-checked={o.value === value} onClick={() => o.value !== value && onChange(o.value)}
            className={cx('flex h-8 items-center justify-center gap-1.5 whitespace-nowrap rounded-ctl border px-1.5 text-[11.5px]',
              o.value === value ? 'border-accent bg-accent-soft text-fg' : 'border-line text-fg-2 hover:border-line-strong hover:text-fg')}>
            {o.icon}<span className="truncate">{o.label}</span>
          </button>
        ))}
      </div>
    </div>
  )
}

export function ColorField({ label: name, value, colors, brand, onChange }: { label: string; value: string; colors: string[]; brand?: string; onChange(c: string): void }) {
  const { t } = useT()
  const all = brand && !colors.includes(brand.toLowerCase()) ? [...colors, brand.toLowerCase()] : colors
  return (
    <div className="flex items-center gap-2">
      <span className={label}>{name}</span>
      <div role="radiogroup" aria-label={name} className="flex flex-wrap gap-1.5">
        {all.map((c) => {
          const on = c.toLowerCase() === value.toLowerCase()
          const isBrand = brand && c === brand.toLowerCase()
          return (
            <button key={c} type="button" role="radio" aria-checked={on} title={isBrand ? t('insp.brandColor') : c}
              aria-label={isBrand ? t('insp.brandColor') : t('insp.colorPick', { c })} onClick={() => onChange(c)}
              style={{ background: c }}
              className={cx('size-6 rounded-full border border-[rgb(255_255_255/0.25)]', on && 'outline outline-2 outline-offset-2 outline-accent')} />
          )
        })}
      </div>
    </div>
  )
}

/** Hiện từ / Đến cho lớp phủ, chữ, âm thanh. */
export function TimingFields({ refItem }: { refItem: ItemRef }) {
  const { t } = useT()
  const project = useEditor((s) => s.project)!
  const item = findItem(project, refItem)
  if (!item) return null
  const dur = projectDuration(project)
  const end = item.start + item.duration
  const upd = useEditor.getState().updateItem
  return (
    <Section title={t('insp.timing')}>
      <NumField label={t('insp.from')} value={item.start} min={0} max={Math.max(0, end - MIN_DUR)} step={0.1} unit="s" slider={false}
        onCommit={(v) => upd(refItem, { start: v, duration: end - v }, 'Đổi thời gian')} />
      <NumField label={t('insp.to')} value={end} min={item.start + MIN_DUR} max={Math.max(dur, end)} step={0.1} unit="s" slider={false}
        onCommit={(v) => upd(refItem, { duration: v - item.start }, 'Đổi thời gian')} />
    </Section>
  )
}

export const PALETTE = ['#03045e', '#0077b6', '#00b4d8', '#90e0ef', '#caf0f8']
/** Màu cho chữ và thẻ trong video của khách, rộng hơn bảng màu giao diện. */
export const VIDEO_COLORS = [...PALETTE, '#f7fbfd', '#05070b', '#ffd60a', '#ff8a00', '#e5383b', '#2a9d5c']
