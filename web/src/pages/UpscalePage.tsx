import { ArrowsLeftRight, DownloadSimple, FloppyDisk, ImageSquare, MagicWand } from '@phosphor-icons/react'
import { useEffect, useRef, useState, type DragEvent } from 'react'
import { Link } from 'react-router'
import { addAsset } from '../api/assets'
import { listProjects } from '../api/projects'
import { upscale, upscaleQuote, type UpscaleModel, type UpscaleQuote } from '../api/tools'
import type { Project } from '../api/types'
import { useT } from '../i18n'
import { cx } from '../lib/format'
import { shrinkForLibrary } from '../lib/shrinkImage'
import { Button } from '../ui/Button'
import { Dropdown } from '../ui/Dropdown'
import { Skeleton } from '../ui/Skeleton'

type Size = { w: number; h: number }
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

/** So sánh trước/sau: ảnh sau nằm dưới, ảnh trước cắt theo thanh kéo. */
function Compare({ before, after, label, beforeText, afterText }: { before: string; after: string; label: string; beforeText: string; afterText: string }) {
  const [pos, setPos] = useState(50)
  return (
    <div className="relative overflow-hidden rounded-card border border-line bg-surface-2">
      <img src={after} alt={afterText} className="block max-h-[70dvh] w-full object-contain" />
      <img src={before} alt={beforeText} className="absolute inset-0 h-full w-full object-contain" style={{ clipPath: `inset(0 ${100 - pos}% 0 0)` }} />
      <div className="pointer-events-none absolute inset-y-0 w-0.5 bg-sky" style={{ left: `${pos}%` }}>
        <span className="absolute top-1/2 left-1/2 flex h-8 w-8 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-surface text-sky shadow-[inset_0_0_0_1px_var(--border-strong)]">
          <ArrowsLeftRight size={16} weight="bold" />
        </span>
      </div>
      <span className="pointer-events-none absolute top-3 left-3 rounded-full bg-bg/80 px-2.5 py-1 text-xs text-fg-2 backdrop-blur">{beforeText}</span>
      <span className="pointer-events-none absolute top-3 right-3 rounded-full bg-bg/80 px-2.5 py-1 text-xs text-fg backdrop-blur">{afterText}</span>
      <input type="range" min={0} max={100} value={pos} onChange={(e) => setPos(Number(e.target.value))} aria-label={label} className="absolute inset-0 h-full w-full cursor-ew-resize opacity-0" />
    </div>
  )
}

export function UpscalePage() {
  const { t } = useT()
  const [quote, setQuote] = useState<UpscaleQuote | null>(null)
  const [projects, setProjects] = useState<Project[]>([])
  const [projectId, setProjectId] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const [model, setModel] = useState<UpscaleModel>('photo')
  const [result, setResult] = useState<Blob | null>(null)
  const [sizes, setSizes] = useState<{ from: Size | null; to: Size | null }>({ from: null, to: null })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [saved, setSaved] = useState<'idle' | 'saving' | 'done' | 'error'>('idle')
  const [dragging, setDragging] = useState(false)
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
    try {
      const out = await upscale(file, model)
      setResult(out)
      const to = await measure(out)
      setSizes((s) => ({ ...s, to }))
      loadQuote()
    } catch (e) {
      setError(`${e instanceof Error ? e.message : String(e)} ${t('tool.upscale.notCharged')}`)
    } finally {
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

  const reset = () => { setFile(null); setResult(null); setSaved('idle'); setError(null); if (input.current) input.current.value = '' }
  const onDrop = (e: DragEvent) => { e.preventDefault(); setDragging(false); choose(e.dataTransfer.files[0]) }
  const outName = file ? file.name.replace(/\.[^.]+$/, '') + '-net.png' : 'anh-net.png'

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 md:px-6">
      <h1 className="text-2xl font-bold tracking-tight">{t('tool.upscale.title')}</h1>
      <p className="mt-1 max-w-[65ch] text-sm text-fg-2">{t('tool.upscale.sub')}</p>

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="min-w-0">
          {result && beforeUrl && afterUrl ? (
            <Compare before={beforeUrl} after={afterUrl} label={t('tool.upscale.compareAria')} beforeText={t('tool.upscale.before')} afterText={t('tool.upscale.after')} />
          ) : (
            <label
              onDragOver={(e) => { e.preventDefault(); setDragging(true) }}
              onDragLeave={() => setDragging(false)}
              onDrop={onDrop}
              className={cx('contour-bg relative flex min-h-[360px] cursor-pointer flex-col items-center justify-center overflow-hidden rounded-card border border-dashed px-6 text-center transition-colors', dragging ? 'border-sky bg-accent-soft' : 'border-line hover:border-[var(--border-strong)]')}
            >
              <input ref={input} type="file" accept={ACCEPT.join(',')} className="sr-only" onChange={(e) => choose(e.target.files?.[0])} aria-label={t('tool.upscale.pick')} />
              {beforeUrl ? (
                <>
                  <img src={beforeUrl} alt={file?.name ?? ''} className={cx('max-h-[60dvh] max-w-full rounded-ctl object-contain', busy && 'opacity-50')} />
                  {busy && <span className="absolute inset-x-0 bottom-4 mx-auto w-fit rounded-full bg-bg/85 px-3 py-1.5 text-sm text-fg backdrop-blur">{t('tool.upscale.running')}</span>}
                </>
              ) : (
                <>
                  <span className="mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-accent-soft text-accent"><ImageSquare size={22} /></span>
                  <span className="font-semibold text-fg">{t('tool.upscale.pick')}</span>
                  <span className="mt-1 text-sm text-fg-2">{t('tool.upscale.limits', { mb, px: quote?.maxSide ?? 2000 })}</span>
                </>
              )}
            </label>
          )}
        </div>

        <aside className="flex flex-col gap-5 rounded-card border border-line bg-surface p-5 self-start">
          {quote === null ? (
            <Skeleton className="h-24 w-full" />
          ) : (
            <>
              <div className="flex flex-col gap-2">
                <span className="text-sm font-medium text-fg">{t('tool.upscale.kind')}</span>
                <Dropdown<UpscaleModel>
                  label={t('tool.upscale.kind')}
                  value={model}
                  onChange={(v) => { setModel(v); setResult(null); setSaved('idle') }}
                  options={[{ value: 'photo', label: t('tool.upscale.photo') }, { value: 'art', label: t('tool.upscale.art') }]}
                  disabled={busy}
                />
              </div>

              {!quote.enabled ? (
                <p className="text-sm text-fg-2">{t('tool.upscale.off')}</p>
              ) : (
                <div className="text-sm text-fg-2">
                  <p className="tabular-nums">{quote.unlimited ? t('credits.unlimited') : t('tool.upscale.price', { cost: quote.cost, credits: quote.credits })}</p>
                  {lacking && <p className="mt-1">{t('tool.upscale.noCredit')} <Link to="/bang-gia" className="font-medium text-sky hover:underline">{t('tool.upscale.pricing')}</Link></p>}
                </div>
              )}

              <Button size="lg" disabled={!canRun} onClick={run}><MagicWand size={18} /> {t('tool.upscale.run')}</Button>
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
