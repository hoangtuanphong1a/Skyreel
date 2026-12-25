import { CaretLeft, CaretRight, FilmSlate, Play, SpeakerHigh, SpeakerSlash, X } from '@phosphor-icons/react'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router'
import { useT, type Key } from '../i18n'
import { cx } from '../lib/format'
import { Button } from '../ui/Button'
import { EmptyState } from '../ui/EmptyState'
import { Skeleton } from '../ui/Skeleton'

/**
 * Mẫu video: đọc /mau/mau.json do engine/xuat-mau-web.py xuất từ engine/samples.
 * Thư mục web/public/mau chỉ có ở máy (gitignore), không có thì hiện trạng thái trống.
 */
export type Nhom = 'bds' | 'san-pham' | 'giai-thich' | 've-tinh'
export interface Mau {
  id: string
  nhom: Nhom
  kieu: string
  ten: { vi: string; en: string }
  mo: { vi: string; en: string }
  giong: string | null
  coTieng: boolean
  thoiLuong: number
  video: string
  bia: string
}

const NHOM: Nhom[] = ['bds', 'san-pham', 'giai-thich', 've-tinh']
const KIEU = ['ban-do-3d', 'can-ho', 'can-ho-bay', 'ghep', 'san-pham', 'isometric', 've-tinh']

function useReducedMotion() {
  const [reduce] = useState(() => typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)
  return reduce
}

export function TemplatesPage() {
  const { t } = useT()
  const [list, setList] = useState<Mau[] | null>(null)
  const [missing, setMissing] = useState(false)
  const [filter, setFilter] = useState<Nhom | 'all'>('all')
  const [open, setOpen] = useState<Mau | null>(null)

  useEffect(() => {
    let alive = true
    fetch('/mau/mau.json')
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((d: Mau[]) => { if (alive) { if (Array.isArray(d) && d.length) setList(d); else setMissing(true) } })
      .catch(() => { if (alive) setMissing(true) })
    return () => { alive = false }
  }, [])

  const groups = useMemo(() => NHOM
    .filter((g) => filter === 'all' || g === filter)
    .map((g) => ({ g, items: (list ?? []).filter((m) => m.nhom === g) }))
    .filter((x) => x.items.length), [list, filter])

  const present = useMemo(() => NHOM.filter((g) => list?.some((m) => m.nhom === g)), [list])

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 md:px-6">
      <div className="flex flex-wrap items-end gap-4">
        <div className="mr-auto">
          <h1 className="text-2xl font-bold tracking-tight">{t('templates.title')}</h1>
          {list && <p className="mt-1 text-sm text-fg-2">{t('templates.sub', { n: list.length })}</p>}
        </div>
        {list && (
          <div role="group" aria-label={t('templates.filter')} className="flex flex-wrap gap-1 rounded-ctl border border-line bg-surface p-1">
            {(['all', ...present] as const).map((f) => (
              <button
                key={f}
                type="button"
                aria-pressed={filter === f}
                onClick={() => setFilter(f)}
                className={cx('h-8 rounded-[8px] px-3 text-sm transition-colors active:scale-[0.98]', filter === f ? 'bg-accent text-white' : 'text-fg-2 hover:bg-surface-2 hover:text-fg')}
              >
                {f === 'all' ? t('templates.all') : t(`templates.group.${f}` as Key)}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="mt-8">
        {missing ? (
          <EmptyState icon={<FilmSlate size={22} />} title={t('templates.emptyTitle')} hint={t('templates.emptyHint')} />
        ) : !list ? (
          <div className="grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
            {Array.from({ length: 5 }, (_, i) => <div key={i}><Skeleton className="aspect-[9/16] w-full" /><Skeleton className="mt-3 h-4 w-3/4" /></div>)}
          </div>
        ) : (
          <div className="space-y-12">
            {groups.map(({ g, items }) => (
              <section key={g} aria-labelledby={`nhom-${g}`}>
                <h2 id={`nhom-${g}`} className="text-lg font-semibold tracking-tight">{t(`templates.group.${g}` as Key)}</h2>
                <div className={cx('mt-4 grid gap-5', g === 've-tinh' ? 'grid-cols-2 sm:grid-cols-4 lg:grid-cols-5' : 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-4')}>
                  {items.map((m) => <Card key={m.id} m={m} onOpen={() => setOpen(m)} />)}
                </div>
              </section>
            ))}
          </div>
        )}
      </div>

      {open && <Viewer m={open} onClose={() => setOpen(null)} />}
    </div>
  )
}

function useMeta(m: Mau) {
  const { t, lang, secs } = useT()
  const kind = KIEU.includes(m.kieu) ? t(`templates.kind.${m.kieu}` as Key) : m.kieu
  const voice = m.giong ? t('templates.voice', { name: m.giong }) : t('templates.noVoice')
  return { title: m.ten[lang], desc: m.mo[lang], kind, voice, dur: secs(Math.round(m.thoiLuong)) }
}

function Card({ m, onOpen }: { m: Mau; onOpen: () => void }) {
  const ref = useRef<HTMLVideoElement>(null)
  const reduce = useReducedMotion()
  const meta = useMeta(m)
  // Rê chuột thì phát thử không tiếng: thấy chuyển động trước khi mở. Giảm chuyển động thì chỉ để ảnh bìa.
  const start = () => { if (!reduce) ref.current?.play?.()?.catch(() => {}) }
  const stop = () => { const v = ref.current; if (v) { v.pause?.(); v.currentTime = 0 } }
  return (
    <button type="button" onClick={onOpen} onMouseEnter={start} onMouseLeave={stop} onFocus={start} onBlur={stop} className="group block text-left" aria-label={meta.title}>
      <div className="relative aspect-[9/16] overflow-hidden rounded-card bg-surface-2 shadow-[inset_0_0_0_1px_var(--border-strong)]">
        <video ref={ref} src={m.video} poster={m.bia} muted loop playsInline preload="none" className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]" />
        <span className="pointer-events-none absolute inset-0 flex items-center justify-center opacity-0 transition-opacity duration-300 group-hover:opacity-100 group-focus-visible:opacity-100">
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[rgb(3_4_94/0.55)] text-white backdrop-blur-sm"><Play size={20} weight="fill" /></span>
        </span>
      </div>
      <p className="mt-3 line-clamp-2 text-sm font-semibold text-fg">{meta.title}</p>
      <p className="mt-0.5 text-xs text-fg-2">{meta.kind}, {meta.dur}</p>
    </button>
  )
}

/** Xem một mẫu lớn. onPrev/onNext có thì hiện nút và phím mũi tên để chuyển mẫu (trang chủ dùng). */
export function Viewer({ m, onClose, onPrev, onNext, onMake }: { m: Mau; onClose: () => void; onPrev?: () => void; onNext?: () => void; onMake?: () => void }) {
  const { t } = useT()
  const nav = useNavigate()
  const meta = useMeta(m)
  const close = useCallback(() => onClose(), [onClose])
  const closeBtn = useRef<HTMLButtonElement>(null)
  useEffect(() => { closeBtn.current?.focus() }, [])
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close()
      if (e.key === 'ArrowLeft' && onPrev) onPrev()
      if (e.key === 'ArrowRight' && onNext) onNext()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [close, onPrev, onNext])
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-[rgb(3_4_94/0.6)] backdrop-blur-sm" onClick={close} />
      <div role="dialog" aria-modal="true" aria-label={meta.title} className="relative grid max-h-[calc(100dvh-2rem)] w-full max-w-3xl grid-cols-1 overflow-hidden rounded-card border border-line bg-surface text-fg shadow-pop md:grid-cols-[minmax(0,340px)_1fr]">
        <div className="relative flex justify-center bg-surface-2">
          {onPrev && <button type="button" aria-label={t('templates.prev')} onClick={onPrev} className="absolute left-2 top-1/2 z-10 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-[rgb(3_4_94/0.55)] text-white backdrop-blur-sm hover:bg-[rgb(3_4_94/0.75)]"><CaretLeft size={18} /></button>}
          {onNext && <button type="button" aria-label={t('templates.next')} onClick={onNext} className="absolute right-2 top-1/2 z-10 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-[rgb(3_4_94/0.55)] text-white backdrop-blur-sm hover:bg-[rgb(3_4_94/0.75)]"><CaretRight size={18} /></button>}
          <video key={m.id} src={m.video} poster={m.bia} controls autoPlay playsInline className="aspect-[9/16] max-h-[70dvh] w-auto md:max-h-[calc(100dvh-2rem)]" />
        </div>
        <div className="flex flex-col p-5 md:p-6">
          <div className="flex items-start gap-3">
            <h2 className="mr-auto text-lg font-semibold leading-snug">{meta.title}</h2>
            <Button ref={closeBtn} variant="subtle" size="sm" icon aria-label={t('common.close')} onClick={close}><X size={16} /></Button>
          </div>
          <p className="mt-2 max-w-[48ch] text-sm leading-relaxed text-fg-2">{meta.desc}</p>
          <dl className="mt-5 grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
            <div><dt className="text-xs text-fg-3">{t('templates.kindLabel')}</dt><dd className="mt-0.5">{meta.kind}</dd></div>
            <div><dt className="text-xs text-fg-3">{t('templates.length')}</dt><dd className="mt-0.5">{meta.dur}</dd></div>
            <div className="col-span-2"><dt className="text-xs text-fg-3">{t('templates.sound')}</dt><dd className="mt-0.5 flex items-center gap-1.5">{m.coTieng ? <SpeakerHigh size={15} /> : <SpeakerSlash size={15} />}{meta.voice}</dd></div>
          </dl>
          <div className="mt-6 md:mt-auto md:pt-6">
            <Button onClick={() => (onMake ? onMake() : nav('/'))}>{t('templates.make')}</Button>
          </div>
        </div>
      </div>
    </div>
  )
}
