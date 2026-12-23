import { ArrowClockwise, Check, Eraser } from '@phosphor-icons/react'
import { useEffect, useRef, useState, type PointerEvent } from 'react'
import { ApiError } from '../api/http'
import { inputUrl, updateSpec, type VideoJob } from '../api/videoJobs'
import { useT } from '../i18n'
import { cx } from '../lib/format'
import { Button } from '../ui/Button'

export type Box = [number, number, number, number]
export interface Room { name: string; img?: string; box?: Box }

const clamp = (v: number) => Math.min(1, Math.max(0, v))
/** Ô nhỏ hơn 2% cạnh coi như bấm nhầm. */
const MIN = 0.02

/**
 * Khách kéo ô quanh từng phòng trên ảnh layout (miễn phí, không gọi AI).
 * Ô lưu theo tỉ lệ 0..1 của ảnh vào spec.rooms[].box; video chiếu ô sáng đúng chỗ khi tới phòng đó.
 */
export function RoomBoxes({ job, onSaved, rooms: value, onChange }: {
  job: VideoJob
  onSaved?: (j: VideoJob) => void
  /** Có onChange: editor giữ danh sách phòng và tự lưu cùng các ô khác, ở đây không có nút lưu. */
  rooms?: Room[]
  onChange?: (rooms: Room[]) => void
}) {
  const { t } = useT()
  const spec = job.spec as { plan?: { img?: string }; rooms?: Room[] } | null
  const layout = spec?.plan?.img
  const [own, setOwn] = useState<Room[]>(() => spec?.rooms?.map((r) => ({ ...r })) ?? [])
  const embedded = !!onChange
  const rooms = embedded ? value ?? [] : own
  const setRooms = embedded ? onChange : setOwn
  const [sel, setSel] = useState(() => Math.max(0, rooms.findIndex((r) => !r.box)))
  const [urls, setUrls] = useState<Record<string, string>>({})
  const [draft, setDraft] = useState<Box | null>(null)
  const [saving, setSaving] = useState(false)
  const [msg, setMsg] = useState('')
  const start = useRef<[number, number] | null>(null)
  const imgRef = useRef<HTMLImageElement>(null)

  // tải ảnh layout và ảnh phòng (cần header đăng nhập nên đi qua blob)
  useEffect(() => {
    const paths = [layout, ...(spec?.rooms ?? []).map((r) => r.img)].filter((p): p is string => !!p)
    const made: string[] = []
    let stop = false
    Promise.all(paths.map(async (p) => [p, await inputUrl(job.id, p)] as const)).then((pairs) => {
      for (const [, u] of pairs) made.push(u)
      if (stop) made.forEach((u) => URL.revokeObjectURL(u))
      else setUrls(Object.fromEntries(pairs))
    }).catch(() => setMsg(t('job.boxLoadErr')))
    return () => { stop = true; made.forEach((u) => URL.revokeObjectURL(u)) }
  }, [job.id, layout]) // eslint-disable-line react-hooks/exhaustive-deps

  if (!layout || !rooms.length) return null

  const at = (e: PointerEvent): [number, number] => {
    const r = imgRef.current!.getBoundingClientRect()
    return [clamp((e.clientX - r.left) / r.width), clamp((e.clientY - r.top) / r.height)]
  }
  const toBox = (a: [number, number], b: [number, number]): Box =>
    [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1])]

  const down = (e: PointerEvent<HTMLDivElement>) => {
    if (!imgRef.current) return
    e.currentTarget.setPointerCapture(e.pointerId)
    start.current = at(e)
    setDraft(null)
  }
  const move = (e: PointerEvent) => { if (start.current) setDraft(toBox(start.current, at(e))) }
  const up = (e: PointerEvent) => {
    if (!start.current) return
    const b = toBox(start.current, at(e))
    start.current = null
    setDraft(null)
    if (b[2] < MIN || b[3] < MIN) return
    const next = rooms.map((r, i) => (i === sel ? { ...r, box: b.map((v) => +v.toFixed(4)) as Box } : r))
    setRooms(next)
    // khoanh xong thì nhảy sang phòng kế tiếp chưa có ô
    const after = next.findIndex((r, i) => i > sel && !r.box)
    if (after >= 0) setSel(after)
  }

  const clear = () => setRooms(rooms.map((r, i) => (i === sel ? { ...r, box: undefined } : r)))
  const done = rooms.filter((r) => r.box).length
  const changed = JSON.stringify(rooms.map((r) => r.box ?? null)) !== JSON.stringify((spec?.rooms ?? []).map((r) => r.box ?? null))

  const save = async () => {
    setSaving(true); setMsg('')
    try {
      onSaved?.(await updateSpec(job.id, { ...job.spec, rooms }))
    } catch (e) {
      setMsg(e instanceof ApiError ? e.message : String(e))
      setSaving(false)
    }
  }

  const pct = (v: number) => `${v * 100}%`
  const shown = rooms.map((r, i) => ({ i, b: i === sel && draft ? draft : r.box })).filter((x): x is { i: number; b: Box } => !!x.b)

  return (
    <section className={embedded ? '' : 'mt-8 rounded-xl bg-surface-2 p-5 shadow-[inset_0_0_0_1px_var(--border)]'}>
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-sm font-semibold">{t('job.boxTitle')}</h2>
        <span className="text-xs text-fg-3">{t('job.boxDone', { n: done, total: rooms.length })}</span>
      </div>
      <p className="mt-1 max-w-[60ch] text-sm text-fg-2">{t('job.boxHint')}</p>

      <div className={cx('mt-4 grid gap-4', !embedded && 'lg:grid-cols-[210px_1fr]')}>
        <ol className={cx('flex gap-2 overflow-x-auto pb-1', !embedded && 'lg:flex-col lg:overflow-visible lg:pb-0')} aria-label={t('job.boxTitle')}>
          {rooms.map((r, i) => (
            <li key={i} className="shrink-0">
              <button type="button" onClick={() => setSel(i)} aria-pressed={i === sel}
                className={cx('flex w-full items-center gap-2.5 rounded-ctl p-1.5 pr-3 text-left text-sm transition-colors',
                  i === sel ? 'bg-surface-3 text-fg shadow-[inset_0_0_0_1px_var(--color-cyan)]' : 'text-fg-2 hover:bg-surface-3/60')}>
                <span className="relative size-10 shrink-0 overflow-hidden rounded-md bg-surface-3">
                  {r.img && urls[r.img] && <img src={urls[r.img]} alt="" className="h-full w-full object-cover" />}
                </span>
                <span className="min-w-0 flex-1 leading-snug line-clamp-2">{i + 1}. {r.name}</span>
                {r.box && <Check size={14} weight="bold" className="shrink-0 text-cyan" aria-label={t('job.boxMarked')} />}
              </button>
            </li>
          ))}
        </ol>

        <div className="min-w-0">
          <div className="relative w-full max-w-[560px] touch-none select-none overflow-hidden rounded-lg bg-white"
            onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={() => { start.current = null; setDraft(null) }}
            style={{ cursor: 'crosshair' }}>
            {urls[layout]
              ? <img ref={imgRef} src={urls[layout]} alt={t('job.boxLayoutAlt')} draggable={false} className="block h-auto w-full" />
              : <div className="aspect-square w-full animate-pulse bg-surface-3" />}
            {shown.map(({ i, b }) => (
              <div key={i} className={cx('pointer-events-none absolute rounded-md border-2', i === sel ? 'border-cyan bg-cyan/15' : 'border-navy/70 bg-navy/10')}
                style={{ left: pct(b[0]), top: pct(b[1]), width: pct(b[2]), height: pct(b[3]) }}>
                <span className={cx('absolute left-1 top-1 rounded px-1.5 text-[11px] font-semibold leading-5', i === sel ? 'bg-cyan text-navy' : 'bg-navy/80 text-white')}>
                  {i + 1}
                </span>
              </div>
            ))}
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-2">
            <Button variant="subtle" size="sm" disabled={!rooms[sel]?.box} onClick={clear}><Eraser size={15} /> {t('job.boxClear')}</Button>
            {!embedded && <>
              <Button size="sm" disabled={!changed || saving} onClick={() => void save()}>
                <ArrowClockwise size={15} /> {saving ? t('job.boxSaving') : t('job.boxSave')}
              </Button>
              <span className="text-xs text-fg-3">{t('job.boxFree')}</span>
            </>}
          </div>
          {msg && <p role="alert" className="mt-2 text-xs text-danger">{msg}</p>}
        </div>
      </div>
    </section>
  )
}
