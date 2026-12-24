import { ArrowsIn, ArrowsLeftRight, DownloadSimple, FloppyDisk, ImageSquare, MagicWand, MagnifyingGlassPlus, StopCircle, X } from '@phosphor-icons/react'
import { useEffect, useRef, useState, type DragEvent, type PointerEvent } from 'react'
import { Link } from 'react-router'
import { addAsset } from '../api/assets'
import { listProjects } from '../api/projects'
import { upscale, upscaleCancel, upscaleProgress, upscaleQuote, type UpscaleModel, type UpscaleProgress, type UpscaleQuote } from '../api/tools'
import type { Project } from '../api/types'
import { useT } from '../i18n'
import { cx } from '../lib/format'
import { shrinkForLibrary, shrinkForWeb } from '../lib/shrinkImage'
import { Button } from '../ui/Button'
import { Dropdown } from '../ui/Dropdown'
import { Skeleton } from '../ui/Skeleton'

type Size = { w: number; h: number }
/** Kiểu ảnh trên giao diện; 'web' = ảnh mạng: thu nhỏ trong trình duyệt rồi gửi lên như ảnh thật. */
type Kind = UpscaleModel | 'web'
const ACCEPT = ['image/jpeg', 'image/png', 'image/webp']

async function measure(b: Blob): Promise<Size | null> {
  try {
    const bmp = await createImageBitmap(b)
    const s = { w: bmp.width, h: bmp.height }
    bmp.close()
    return s
  } catch {
    return null
  }
}

/** URL tạm cho blob, tự thu hồi khi đổi blob hoặc rời trang. */
function useObjectUrl(b: Blob | null): string | null {
  const [url, setUrl] = useState<string | null>(null)
  useEffect(() => {
    if (!b) { setUrl(null); return }
    const u = URL.createObjectURL(b)
    setUrl(u)
    return () => URL.revokeObjectURL(u)
  }, [b])
  return url
}

type CompareText = { label: string; before: string; after: string; zoomIn: string; zoomOut: string }

/** So sánh trước/sau: ảnh sau nằm dưới, ảnh trước cắt theo thanh kéo.
 *  Kéo thẳng trên ảnh hoặc dùng thanh bên dưới; "Xem 100%" hiện ảnh đúng kích thước thật để soi độ nét. */
function Compare({ before, after, natural, text }: { before: string; after: string; natural: Size | null; text: CompareText }) {
  const [pos, setPos] = useState(50)
  const [zoom, setZoom] = useState(false)
  const dragging = useRef(false)
  const big = zoom && !!natural
  const moveTo = (e: PointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect()
    setPos(Math.round(Math.min(100, Math.max(0, ((e.clientX - r.left) / r.width) * 100))))
  }
  // khi phóng to thì kéo trên ảnh để cuộn, chỉnh vị trí bằng thanh bên dưới
  const drag = big ? {} : {
    onPointerDown: (e: PointerEvent<HTMLDivElement>) => { dragging.current = true; e.currentTarget.setPointerCapture(e.pointerId); moveTo(e) },
    onPointerMove: (e: PointerEvent<HTMLDivElement>) => { if (dragging.current) moveTo(e) },
    onPointerUp: () => { dragging.current = false },
    onPointerCancel: () => { dragging.current = false },
  }
  return (
    <div className="flex flex-col gap-3">
      <div className={cx('relative rounded-card border border-line bg-surface-2', big ? 'max-h-[70dvh] overflow-auto' : 'overflow-hidden')}>
        <div className={cx('relative select-none', !big && 'cursor-ew-resize touch-pan-y')} style={big ? { width: natural.w } : undefined} {...drag}>
          <img src={after} alt={text.after} draggable={false} className={cx('block w-full', !big && 'max-h-[70dvh] object-contain')} />
          <img src={before} alt={text.before} draggable={false} className="absolute inset-0 h-full w-full object-contain" style={{ clipPath: `inset(0 ${100 - pos}% 0 0)` }} />
          <div className="pointer-events-none absolute inset-y-0 w-0.5 bg-sky" style={{ left: `${pos}%` }}>
            {!big && (
              <span className="absolute top-1/2 left-1/2 flex h-8 w-8 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-surface text-sky shadow-[inset_0_0_0_1px_var(--border-strong)]">
                <ArrowsLeftRight size={16} weight="bold" />
              </span>
            )}
          </div>
        </div>
        {!big && (
          <>
            <span className="pointer-events-none absolute top-3 left-3 rounded-full bg-bg/80 px-2.5 py-1 text-xs text-fg-2 backdrop-blur">{text.before}</span>
            <span className="pointer-events-none absolute top-3 right-3 rounded-full bg-bg/80 px-2.5 py-1 text-xs text-fg backdrop-blur">{text.after}</span>
          </>
        )}
      </div>
      <div className="flex flex-wrap items-center gap-3 text-sm">
        <span className="w-20 tabular-nums text-fg-2">{text.before} {pos}%</span>
        <input type="range" min={0} max={100} value={pos} onChange={(e) => setPos(Number(e.target.value))} aria-label={text.label} className="h-2 min-w-[140px] flex-1 cursor-ew-resize accent-sky" />
        <span className="w-20 text-right tabular-nums text-fg">{text.after} {100 - pos}%</span>
        {natural && (
          <Button variant="ghost" onClick={() => setZoom((z) => !z)} aria-pressed={zoom}>
            {zoom ? <ArrowsIn size={16} /> : <MagnifyingGlassPlus size={16} />} {zoom ? text.zoomOut : text.zoomIn}
          </Button>
        )}
      </div>
    </div>
  )
}

const newTicket = () => globalThis.crypto?.randomUUID?.() ?? `t-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

type DevelopText = { queued: string; progress: (p: number) => string; eta: (sec: number) => string }

/** Ảnh đang làm nét: mờ rồi rõ dần theo %, vệt sáng quét qua, thanh tiến độ và thời gian còn lại.
 *  Thời gian còn lại ước theo tốc độ từ lúc engine bắt đầu chạy (không tính lúc chờ lượt). */
function Developing({ src, progress, runningSince, text }: { src: string; progress: UpscaleProgress; runningSince: number | null; text: DevelopText }) {
  const p = progress.state === 'running' ? progress.percent : 0
  const shown = Math.min(99, Math.floor(p))
  const elapsed = runningSince ? (Date.now() - runningSince) / 1000 : 0
  const left = p >= 3 && p < 100 && elapsed > 2 ? Math.round((elapsed * (100 - p)) / p) : null
  return (
    <div role="status" aria-live="polite" className="relative flex min-h-[360px] items-center justify-center overflow-hidden rounded-card border border-line bg-surface-2 p-4">
      <div className="relative overflow-hidden rounded-ctl">
        <img
          src={src}
          alt=""
          className="block max-h-[60dvh] max-w-full object-contain transition-[filter] duration-700 ease-out"
          style={{ filter: `blur(${(16 * (1 - p / 100)).toFixed(1)}px) saturate(${(0.55 + 0.45 * (p / 100)).toFixed(2)})` }}
        />
        {p < 100 && <span className="develop-sweep" />}
      </div>
      <div className="absolute inset-x-4 bottom-4 mx-auto max-w-sm rounded-ctl bg-bg/85 px-4 py-3 backdrop-blur">
        <div className="flex items-baseline justify-between gap-3 text-sm">
          <span className="font-medium tabular-nums text-fg">{progress.state === 'queued' ? text.queued : text.progress(shown)}</span>
          {left !== null && <span className="tabular-nums text-fg-2">{text.eta(left)}</span>}
        </div>
        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-surface-2">
          <div className="h-full rounded-full bg-accent transition-[width] duration-700 ease-out" style={{ width: `${p}%` }} />
        </div>
      </div>
    </div>
  )
}

export function UpscalePage() {
  const { t } = useT()
  const [quote, setQuote] = useState<UpscaleQuote | null>(null)
  const [projects, setProjects] = useState<Project[]>([])
  const [projectId, setProjectId] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const [model, setModel] = useState<Kind>('photo')
  const [result, setResult] = useState<Blob | null>(null)
  const [sizes, setSizes] = useState<{ from: Size | null; to: Size | null }>({ from: null, to: null })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [saved, setSaved] = useState<'idle' | 'saving' | 'done' | 'error'>('idle')
  const [dragging, setDragging] = useState(false)
  const [progress, setProgress] = useState<UpscaleProgress>({ state: 'queued', percent: 0 })
  const runningSince = useRef<number | null>(null)
  const ticketRef = useRef<string | null>(null)
  const stoppedRef = useRef(false)
  const [stopping, setStopping] = useState(false)
  const input = useRef<HTMLInputElement>(null)
  const beforeUrl = useObjectUrl(file)
  const afterUrl = useObjectUrl(result)

  const loadQuote = () => upscaleQuote().then(setQuote).catch(() => setQuote(null))
  useEffect(() => {
    loadQuote()
    listProjects().then((l) => { setProjects(l); setProjectId(l[0]?.id ?? '') }).catch(() => setProjects([]))
  }, [])

  const mb = Math.round((quote?.maxBytes ?? 10 * 1024 * 1024) / 1024 / 1024)
  const lacking = !!quote && !quote.unlimited && quote.credits < quote.cost
  const canRun = !!file && !!quote?.enabled && !lacking && !busy

  const choose = (f: File | undefined) => {
    if (!f) return
    setResult(null); setSaved('idle'); setError(null)
    if (!ACCEPT.includes(f.type)) { setFile(null); return }
    if (quote && f.size > quote.maxBytes) { setFile(null); setError(t('tool.upscale.tooBig', { mb })); return }
    setFile(f)
    measure(f).then((s) => setSizes({ from: s, to: null }))
  }

  const run = async () => {
    if (!file) return
    setBusy(true); setError(null); setSaved('idle')
    const ticket = newTicket()
    ticketRef.current = ticket; stoppedRef.current = false; setStopping(false)
    setProgress({ state: 'queued', percent: 0 }); runningSince.current = null
    const poll = () => upscaleProgress(ticket).then((pr) => {
      if (pr.state === 'idle') return
      if (pr.state === 'running' && runningSince.current === null) runningSince.current = Date.now()
      setProgress(pr)
    }).catch(() => undefined)
    const timer = setInterval(poll, 1000)
    try {
      const input = model === 'web' ? await shrinkForWeb(file) : file
      const out = await upscale(input, model === 'web' ? 'photo' : model, ticket)
      clearInterval(timer)
      // cho ảnh rõ hẳn một nhịp rồi mới chuyển sang khung so sánh
      setProgress({ state: 'running', percent: 100 })
      await sleep(600)
      setResult(out)
      const to = await measure(out)
      setSizes((s) => ({ ...s, to }))
      loadQuote()
    } catch (e) {
      // bấm dừng: server trả 409, không coi là lỗi; giữ ảnh để làm lại hoặc đổi ảnh
      if (stoppedRef.current) setError(t('tool.upscale.stopped'))
      else setError(`${e instanceof Error ? e.message : String(e)} ${t('tool.upscale.notCharged')}`)
    } finally {
      clearInterval(timer)
      ticketRef.current = null
      setStopping(false)
      setBusy(false)
    }
  }

  const save = async () => {
    if (!result || !file || !projectId) return
    setSaved('saving')
    try {
      await addAsset(projectId, await shrinkForLibrary(result, file.name), 'khac')
      setSaved('done')
    } catch {
      setSaved('error')
    }
  }

  const stop = async () => {
    const ticket = ticketRef.current
    if (!ticket || stopping) return
    stoppedRef.current = true; setStopping(true)
    try { await upscaleCancel(ticket) } catch { stoppedRef.current = false; setStopping(false) }
  }

  // dán ảnh từ nơi khác (Ctrl+V): ảnh chụp màn hình, ảnh copy từ web hoặc từ thư mục
  const pasteRef = useRef<(f: File) => void>(() => undefined)
  pasteRef.current = (f) => { if (!busy) choose(f) }
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      if (e.target instanceof Element && e.target.closest('input, textarea, [contenteditable="true"]')) return
      const f = [...(e.clipboardData?.files ?? [])].find((x) => x.type.startsWith('image/'))
      if (!f) return
      e.preventDefault()
      pasteRef.current(f)
    }
    window.addEventListener('paste', onPaste)
    return () => window.removeEventListener('paste', onPaste)
  }, [])

  const reset = () => { setFile(null); setResult(null); setSaved('idle'); setError(null); if (input.current) input.current.value = '' }
  const onDrop = (e: DragEvent) => { e.preventDefault(); setDragging(false); choose(e.dataTransfer.files[0]) }
  const outName = file ? file.name.replace(/\.[^.]+$/, '') + '-net.png' : 'anh-net.png'

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 md:px-6">
      <h1 className="text-2xl font-bold tracking-tight">{t('tool.upscale.title')}</h1>
      <p className="mt-1 max-w-[65ch] text-sm text-fg-2">{t('tool.upscale.sub')}</p>

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="min-w-0">
          {busy && beforeUrl ? (
            <Developing
              src={beforeUrl}
              progress={progress}
              runningSince={runningSince.current}
              text={{
                queued: t('tool.upscale.queued'),
                progress: (p) => t('tool.upscale.progress', { p }),
                eta: (sec) => (sec < 60 ? t('tool.upscale.etaSec', { s: sec }) : t('tool.upscale.etaMin', { m: Math.ceil(sec / 60) })),
              }}
            />
          ) : result && beforeUrl && afterUrl ? (
            <Compare before={beforeUrl} after={afterUrl} natural={sizes.to} text={{ label: t('tool.upscale.compareAria'), before: t('tool.upscale.before'), after: t('tool.upscale.after'), zoomIn: t('tool.upscale.zoomIn'), zoomOut: t('tool.upscale.zoomOut') }} />
          ) : (
            <div className="relative">
            <label
              onDragOver={(e) => { e.preventDefault(); setDragging(true) }}
              onDragLeave={() => setDragging(false)}
              onDrop={onDrop}
              className={cx('contour-bg relative flex min-h-[360px] cursor-pointer flex-col items-center justify-center overflow-hidden rounded-card border border-dashed px-6 text-center transition-colors', dragging ? 'border-sky bg-accent-soft' : 'border-line hover:border-[var(--border-strong)]')}
            >
              <input ref={input} type="file" accept={ACCEPT.join(',')} className="sr-only" onChange={(e) => choose(e.target.files?.[0])} aria-label={t('tool.upscale.pick')} />
              {beforeUrl ? (
                <img src={beforeUrl} alt={file?.name ?? ''} className="max-h-[60dvh] max-w-full rounded-ctl object-contain" />
              ) : (
                <>
                  <span className="mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-accent-soft text-accent"><ImageSquare size={22} /></span>
                  <span className="font-semibold text-fg">{t('tool.upscale.pick')}</span>
                  <span className="mt-1 text-sm text-fg-2">{t('tool.upscale.limits', { mb, px: quote?.maxSide ?? 2000 })}</span>
                  <span className="mt-1 text-xs text-fg-2">{t('tool.upscale.pasteHint')}</span>
                </>
              )}
            </label>
            {file && (
              <button type="button" onClick={reset} aria-label={t('tool.upscale.remove')} title={t('tool.upscale.remove')} className="absolute top-3 right-3 flex h-9 w-9 items-center justify-center rounded-full bg-bg/85 text-fg backdrop-blur transition-colors hover:bg-surface-2">
                <X size={18} weight="bold" />
              </button>
            )}
            </div>
          )}
        </div>

        <aside className="flex flex-col gap-5 rounded-card border border-line bg-surface p-5 self-start">
          {quote === null ? (
            <Skeleton className="h-24 w-full" />
          ) : (
            <>
              <div className="flex flex-col gap-2">
                <span className="text-sm font-medium text-fg">{t('tool.upscale.kind')}</span>
                <Dropdown<Kind>
                  label={t('tool.upscale.kind')}
                  value={model}
                  onChange={(v) => { setModel(v); setResult(null); setSaved('idle') }}
                  options={[{ value: 'photo', label: t('tool.upscale.photo') }, { value: 'web', label: t('tool.upscale.web') }, { value: 'art', label: t('tool.upscale.art') }]}
                  disabled={busy}
                />
                {model === 'web' && <p className="text-xs text-fg-2">{t('tool.upscale.webHint')}</p>}
              </div>

              {!quote.enabled ? (
                <p className="text-sm text-fg-2">{t('tool.upscale.off')}</p>
              ) : (
                <div className="text-sm text-fg-2">
                  <p className="tabular-nums">{quote.unlimited ? t('credits.unlimited') : t('tool.upscale.price', { cost: quote.cost, credits: quote.credits })}</p>
                  {lacking && <p className="mt-1">{t('tool.upscale.noCredit')} <Link to="/bang-gia" className="font-medium text-sky hover:underline">{t('tool.upscale.pricing')}</Link></p>}
                </div>
              )}

              {busy ? (
                <Button size="lg" variant="ghost" disabled={stopping} onClick={stop}><StopCircle size={18} /> {stopping ? t('tool.upscale.stopping') : t('tool.upscale.stop')}</Button>
              ) : (
                <Button size="lg" disabled={!canRun} onClick={run}><MagicWand size={18} /> {t('tool.upscale.run')}</Button>
              )}
              {error && <p role="alert" className="text-sm text-danger">{error}</p>}

              {result && afterUrl && (
                <div className="flex flex-col gap-3 border-t border-line pt-5">
                  {sizes.from && sizes.to && (
                    <p className="text-sm tabular-nums text-fg-2">{t('tool.upscale.sizes', { w1: sizes.from.w, h1: sizes.from.h, w2: sizes.to.w, h2: sizes.to.h })}</p>
                  )}
                  <a href={afterUrl} download={outName} className="inline-flex h-9 items-center justify-center gap-2 rounded-ctl border border-line text-sm font-medium text-fg transition-colors hover:bg-surface-2">
                    <DownloadSimple size={16} /> {t('tool.upscale.download')}
                  </a>
                  <div className="flex flex-col gap-2">
                    <span className="text-sm font-medium text-fg">{t('tool.upscale.project')}</span>
                    {projects.length > 0 ? (
                      <Dropdown<string> label={t('tool.upscale.project')} value={projectId} onChange={(v) => { setProjectId(v); setSaved('idle') }} options={projects.map((p) => ({ value: p.id, label: p.name }))} />
                    ) : (
                      <p className="text-sm text-fg-2">{t('tool.upscale.noProject')}</p>
                    )}
                    <Button variant="ghost" disabled={!projectId || saved === 'saving' || saved === 'done'} onClick={save}>
                      <FloppyDisk size={16} /> {saved === 'done' ? t('tool.upscale.saved') : t('tool.upscale.save')}
                    </Button>
                    {saved === 'error' && <p role="alert" className="text-sm text-danger">{t('tool.upscale.saveErr')}</p>}
                  </div>
                  <Button variant="subtle" onClick={reset}>{t('tool.upscale.again')}</Button>
                </div>
              )}
            </>
          )}
        </aside>
      </div>
    </div>
  )
}
