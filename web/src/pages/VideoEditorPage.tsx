import { ArrowClockwise, ArrowLeft, CurrencyCircleDollar, DoorOpen, FilmSlate, GlobeHemisphereEast, House, MapTrifold, Plus, Trash, WarningCircle } from '@phosphor-icons/react'
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Link, useParams } from 'react-router'
import { ApiError } from '../api/http'
import { getJob, isWorking, updateSpec, videoUrl, type VideoJob } from '../api/videoJobs'
import { RoomBoxes, type Room } from '../components/RoomBoxes'
import { useT, type Key } from '../i18n'
import { cx } from '../lib/format'
import { sceneAt, sceneTimeline, type SceneId } from '../lib/videoScenes'
import { Button } from '../ui/Button'
import { Field } from '../ui/Field'
import { Skeleton } from '../ui/Skeleton'

type Pair = [string, string?]
interface Spec {
  place?: { label?: string; note?: string; [k: string]: unknown }
  title?: Pair
  hero?: { img: string; chip?: string; lines?: Pair }
  plan?: { img?: string; floor?: string; chip?: string; caption?: string; floorCaption?: string; headline?: Pair }
  rooms?: Room[]
  roomsNote?: string
  price?: { code?: string; label?: string; value: string; unit?: string }
  specs?: [string, string][]
  [k: string]: unknown
}

const SCENES: Record<SceneId, { label: Key; icon: ReactNode }> = {
  sat: { label: 'vedit.sat', icon: <GlobeHemisphereEast size={18} /> },
  hero: { label: 'vedit.hero', icon: <House size={18} /> },
  plan: { label: 'vedit.plan', icon: <MapTrifold size={18} /> },
  rooms: { label: 'vedit.rooms', icon: <DoorOpen size={18} /> },
  price: { label: 'vedit.price', icon: <CurrencyCircleDollar size={18} /> },
}

const clone = (s: unknown): Spec => JSON.parse(JSON.stringify(s ?? {}))
const fmt = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`

/**
 * Cửa sổ sửa video agent đã làm: cảnh bên trái, video giữa, ô sửa của cảnh bên phải.
 * Sửa chữ, khoanh phòng rồi "Lưu và làm lại video" (PUT spec, server render lại, không tốn credit).
 */
export function VideoEditorPage() {
  const { id = '' } = useParams()
  const { t } = useT()
  const [job, setJob] = useState<VideoJob | null>(null)
  const [err, setErr] = useState('')
  const [draft, setDraft] = useState<Spec | null>(null)
  const [url, setUrl] = useState<string | null>(null)
  const [sel, setSel] = useState<SceneId | null>(null)
  const [now, setNow] = useState(0)
  const [saving, setSaving] = useState(false)
  const [msg, setMsg] = useState('')
  const [poll, setPoll] = useState(0)
  const vid = useRef<HTMLVideoElement>(null)

  // tải job, hỏi lại định kỳ khi đang render
  useEffect(() => {
    let stop = false, timer = 0
    const tick = async () => {
      try {
        const j = await getJob(id)
        if (stop) return
        setJob(j); setErr('')
        setDraft((d) => d ?? clone(j.spec))
        if (isWorking(j.status)) timer = window.setTimeout(tick, 2500)
      } catch (e) {
        if (!stop) setErr(e instanceof ApiError ? e.message : String(e))
      }
    }
    void tick()
    return () => { stop = true; clearTimeout(timer) }
  }, [id, poll])

  const ready = job?.status === 'DONE' && job.hasVideo
  const stamp = job?.updatedAt
  useEffect(() => {
    if (!ready) return
    let u: string | null = null, stop = false
    videoUrl(id).then((x) => { if (stop) URL.revokeObjectURL(x); else { u = x; setUrl(x) } }).catch(() => setUrl(null))
    return () => { stop = true; if (u) URL.revokeObjectURL(u); setUrl(null) }
  }, [id, ready, stamp])

  // cảnh tính theo spec đã render (video đang phát), không theo bản nháp
  const spans = useMemo(() => sceneTimeline(job?.spec), [job?.spec])
  const current = sel ?? spans[0]?.id ?? null
  const playing = sceneAt(spans, now)
  const changed = !!job && !!draft && JSON.stringify(draft) !== JSON.stringify(job.spec ?? {})

  const pick = (s: SceneId) => {
    setSel(s)
    const span = spans.find((x) => x.id === s)
    if (vid.current && span) { vid.current.currentTime = span.start + 0.05; void vid.current.play().catch(() => {}) }
  }

  const edit = (fn: (d: Spec) => void) => setDraft((d) => { const n = clone(d); fn(n); return n })

  const save = async () => {
    if (!draft) return
    setSaving(true); setMsg('')
    try {
      const j = await updateSpec(id, draft)
      setJob(j); setDraft(clone(j.spec)); setPoll((n) => n + 1)
    } catch (e) {
      setMsg(e instanceof ApiError ? e.message : String(e))
    } finally {
      setSaving(false)
    }
  }

  const status = !job ? '' : job.status === 'DONE' ? t('job.done') : job.status === 'FAILED' ? t('job.failed') : job.status === 'QUEUED' ? t('job.queued') : t('job.running')

  return (
    <div className="flex min-h-[100dvh] flex-col bg-bg text-fg lg:h-[100dvh]">
      {/* thanh trên */}
      <header className="flex h-14 shrink-0 items-center gap-3 border-b border-line px-3 md:px-4">
        <Link to={`/video/${id}`} className="inline-flex h-9 items-center gap-1.5 rounded-ctl px-2 text-sm text-fg-2 hover:bg-surface-2 hover:text-fg">
          <ArrowLeft size={15} /> <span className="hidden sm:inline">{t('vedit.back')}</span>
        </Link>
        <h1 className="min-w-0 truncate text-sm font-semibold">{t('vedit.title')}</h1>
        <span className="hidden text-xs text-fg-3 md:inline">{status}</span>
        <div className="ml-auto flex items-center gap-2">
          {changed && <span className="hidden text-xs text-fg-3 sm:inline">{t('vedit.unsaved')}</span>}
          <Button size="sm" disabled={!changed || saving || !!job && isWorking(job.status)} onClick={() => void save()}>
            <ArrowClockwise size={15} /> {saving ? t('job.boxSaving') : t('job.boxSave')}
          </Button>
        </div>
      </header>
      {msg && <p role="alert" className="border-b border-line px-4 py-2 text-xs text-danger">{msg}</p>}
      {err && !job && <p role="alert" className="p-6 text-sm text-danger">{err}</p>}

      <div className="grid min-h-0 flex-1 grid-cols-1 lg:grid-cols-[220px_minmax(0,1fr)_380px]">
        {/* danh sách cảnh */}
        <nav aria-label={t('vedit.scenes')} className="border-b border-line p-3 lg:overflow-y-auto lg:border-b-0 lg:border-r">
          <p className="mb-2 hidden px-2 text-xs font-medium text-fg-3 lg:block">{t('vedit.scenes')}</p>
          <ol className="flex gap-1.5 overflow-x-auto lg:flex-col lg:overflow-visible">
            {spans.map((s) => (
              <li key={s.id} className="shrink-0">
                <button type="button" onClick={() => pick(s.id)} aria-pressed={current === s.id}
                  className={cx('flex w-full items-center gap-2.5 rounded-ctl px-2.5 py-2 text-left text-sm transition-colors',
                    current === s.id ? 'bg-surface-3 text-fg shadow-[inset_0_0_0_1px_var(--color-cyan)]' : 'text-fg-2 hover:bg-surface-2')}>
                  <span className={cx(playing === s.id ? 'text-cyan' : 'text-fg-3')}>{SCENES[s.id].icon}</span>
                  <span className="flex-1 whitespace-nowrap">{t(SCENES[s.id].label)}</span>
                  <span className="num text-[11px] text-fg-3">{fmt(s.start)}</span>
                </button>
              </li>
            ))}
            {!spans.length && job && <li className="px-2 text-sm text-fg-3">{t('vedit.noScenes')}</li>}
          </ol>
        </nav>

        {/* video */}
        <section className="flex min-h-0 items-center justify-center bg-surface-2/40 p-4 lg:p-6">
          <div className="relative aspect-[9/16] h-auto w-full max-w-[340px] overflow-hidden rounded-[18px] bg-surface-2 shadow-[inset_0_0_0_1px_var(--border-strong)] lg:h-full lg:max-h-[calc(100dvh-8rem)] lg:w-auto lg:max-w-none">
            {url && !(job && isWorking(job.status)) ? (
              <video ref={vid} src={url} controls muted playsInline onTimeUpdate={(e) => setNow(e.currentTarget.currentTime)}
                className="h-full w-full object-cover" aria-label={t('job.title')} />
            ) : job && isWorking(job.status) ? (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 p-8 text-center">
                <FilmSlate size={34} className="text-sky" />
                <p className="text-sm text-fg-2">{job.step || t('job.queued')}</p>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-3" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={job.progress}>
                  <div className="h-full rounded-full bg-cyan transition-[width] duration-700" style={{ width: `${job.progress}%` }} />
                </div>
                <p className="num text-2xl font-semibold">{job.progress}%</p>
              </div>
            ) : job?.status === 'FAILED' ? (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-8 text-center">
                <WarningCircle size={34} className="text-danger" />
                <p className="text-sm text-fg-2">{job.error}</p>
              </div>
            ) : (
              <Skeleton className="absolute inset-0" />
            )}
          </div>
        </section>

        {/* ô sửa cảnh */}
        <aside aria-label={t('vedit.inspector')} className="border-t border-line p-4 lg:overflow-y-auto lg:border-l lg:border-t-0">
          {draft && current && job ? (
            <>
              <h2 className="mb-4 flex items-center gap-2 text-sm font-semibold">{SCENES[current].icon} {t(SCENES[current].label)}</h2>
              <Inspector scene={current} d={draft} edit={edit} job={job} />
              <p className="mt-6 text-xs text-fg-3">{t('job.boxFree')}</p>
            </>
          ) : (
            <div className="space-y-3"><Skeleton className="h-5 w-32" /><Skeleton className="h-10 w-full" /><Skeleton className="h-10 w-full" /></div>
          )}
        </aside>
      </div>
    </div>
  )
}

function Inspector({ scene, d, edit, job }: { scene: SceneId; d: Spec; edit: (fn: (d: Spec) => void) => void; job: VideoJob }) {
  const { t } = useT()
  const f = (label: Key, value: string | undefined, set: (v: string, d: Spec) => void, max = 80) => (
    <Field label={t(label)} value={value ?? ''} maxLength={max} onChange={(e) => { const v = e.target.value; edit((n) => set(v, n)) }} />
  )
  const pair = (p: Pair | undefined, i: 0 | 1, v: string): Pair => { const n: Pair = [p?.[0] ?? '', p?.[1]]; n[i] = v; return n }

  if (scene === 'sat') return (
    <div className="space-y-4">
      {f('vedit.placeLabel', d.place?.label, (v, n) => { n.place = { ...n.place, label: v } })}
      {f('vedit.line1', d.title?.[0], (v, n) => { n.title = pair(n.title, 0, v) })}
      {f('vedit.line2', d.title?.[1], (v, n) => { n.title = pair(n.title, 1, v) })}
      {f('vedit.note', d.place?.note, (v, n) => { n.place = { ...n.place, note: v } }, 140)}
    </div>
  )
  if (scene === 'hero') return (
    <div className="space-y-4">
      {f('vedit.chip', d.hero?.chip, (v, n) => { if (n.hero) n.hero.chip = v })}
      {f('vedit.line1', d.hero?.lines?.[0], (v, n) => { if (n.hero) n.hero.lines = pair(n.hero.lines, 0, v) })}
      {f('vedit.line2', d.hero?.lines?.[1], (v, n) => { if (n.hero) n.hero.lines = pair(n.hero.lines, 1, v) })}
    </div>
  )
  if (scene === 'plan') return (
    <div className="space-y-4">
      {f('vedit.chip', d.plan?.chip, (v, n) => { n.plan = { ...n.plan, chip: v } })}
      {f('vedit.line1', d.plan?.headline?.[0], (v, n) => { n.plan = { ...n.plan, headline: pair(n.plan?.headline, 0, v) } })}
      {f('vedit.line2', d.plan?.headline?.[1], (v, n) => { n.plan = { ...n.plan, headline: pair(n.plan?.headline, 1, v) } })}
      {d.plan?.floor && f('vedit.floorCaption', d.plan.floorCaption, (v, n) => { n.plan = { ...n.plan, floorCaption: v } })}
      {d.plan?.img && f('vedit.caption', d.plan.caption, (v, n) => { n.plan = { ...n.plan, caption: v } })}
    </div>
  )
  if (scene === 'rooms') return (
    <div className="space-y-4">
      {(d.rooms ?? []).map((r, i) => (
        <Field key={i} label={t('vedit.roomName', { n: i + 1 })} value={r.name} maxLength={40}
          onChange={(e) => { const v = e.target.value; edit((n) => { if (n.rooms?.[i]) n.rooms[i].name = v }) }} />
      ))}
      {f('vedit.roomsNote', d.roomsNote, (v, n) => { n.roomsNote = v }, 140)}
      <RoomBoxes job={job} rooms={d.rooms ?? []} onChange={(rooms) => edit((n) => { n.rooms = rooms })} />
    </div>
  )
  // giá + thông số
  const specs = d.specs ?? []
  return (
    <div className="space-y-4">
      {f('vedit.code', d.price?.code, (v, n) => { n.price = { value: '', ...n.price, code: v } })}
      {f('vedit.priceLabel', d.price?.label, (v, n) => { n.price = { value: '', ...n.price, label: v } })}
      <div className="grid grid-cols-[1fr_90px] gap-2">
        {f('vedit.priceValue', d.price?.value, (v, n) => { n.price = { ...n.price, value: v } }, 20)}
        {f('vedit.unit', d.price?.unit, (v, n) => { n.price = { value: '', ...n.price, unit: v } }, 12)}
      </div>
      <div>
        <p className="mb-1.5 text-sm font-medium">{t('vedit.specs')}</p>
        <ul className="space-y-2">
          {specs.map(([k, v], i) => (
            <li key={i} className="grid grid-cols-[1fr_1fr_auto] gap-2">
              <input aria-label={t('vedit.specKey')} value={k} maxLength={30} onChange={(e) => { const x = e.target.value; edit((n) => { n.specs![i][0] = x }) }}
                className="h-9 min-w-0 rounded-ctl border border-line bg-surface px-2.5 text-sm focus:border-accent focus:outline-none" />
              <input aria-label={t('vedit.specValue')} value={v} maxLength={40} onChange={(e) => { const x = e.target.value; edit((n) => { n.specs![i][1] = x }) }}
                className="h-9 min-w-0 rounded-ctl border border-line bg-surface px-2.5 text-sm focus:border-accent focus:outline-none" />
              <Button variant="subtle" icon size="md" aria-label={t('vedit.specRemove')} onClick={() => edit((n) => { n.specs!.splice(i, 1) })}><Trash size={15} /></Button>
            </li>
          ))}
        </ul>
        {specs.length < 8 && (
          <Button variant="ghost" size="sm" className="mt-2" onClick={() => edit((n) => { n.specs = [...(n.specs ?? []), ['', '']] })}>
            <Plus size={14} /> {t('vedit.specAdd')}
          </Button>
        )}
      </div>
    </div>
  )
}

export default VideoEditorPage
