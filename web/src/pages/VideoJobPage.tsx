import { ArrowLeft, CheckCircle, DownloadSimple, FilmSlate, PaperPlaneRight, PencilSimple, WarningCircle } from '@phosphor-icons/react'
import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { ApiError } from '../api/http'
import { agentEdit, approveJob, getJob, isWorking, jobStatus, stillUrl, videoUrl, voiceUrl, type VideoJob } from '../api/videoJobs'
import { RoomBoxes } from '../components/RoomBoxes'
import { useT } from '../i18n'
import { cx } from '../lib/format'
import { Button } from '../ui/Button'
import { Skeleton } from '../ui/Skeleton'

const revoke = (u: string) => URL.revokeObjectURL?.(u)

/**
 * Trang một video: tiến độ thật từ server, phát + tải MP4, nhờ agent sửa (khi server bật).
 * Skill bản đồ 3D dừng ở REVIEW: khách xem ảnh tĩnh, nghe lời đọc rồi mới duyệt render.
 */
export function VideoJobPage() {
  const { id = '' } = useParams()
  const nav = useNavigate()
  const { t, lang } = useT()
  const [job, setJob] = useState<VideoJob | null>(null)
  const [err, setErr] = useState('')
  const [url, setUrl] = useState<string | null>(null)
  const [agent, setAgent] = useState<{ agentAi: boolean; credits: number; unlimited?: boolean } | null>(null)
  const [ask, setAsk] = useState('')
  const [asking, setAsking] = useState(false)
  const [note, setNote] = useState('')
  const [poll, setPoll] = useState(0)
  const [stillSrc, setStillSrc] = useState<Record<string, string>>({})
  const [voice, setVoice] = useState<string | null>(null)
  const [pick, setPick] = useState<string | null>(null)
  const [approving, setApproving] = useState(false)

  // hỏi trạng thái định kỳ khi video đang làm
  useEffect(() => {
    let stop = false, timer = 0
    const tick = async () => {
      try {
        const j = await getJob(id)
        if (stop) return
        setJob(j); setErr('')
        if (isWorking(j.status)) timer = window.setTimeout(tick, 2500)
      } catch (e) {
        if (!stop) setErr(e instanceof ApiError ? e.message : String(e))
      }
    }
    void tick()
    return () => { stop = true; clearTimeout(timer) }
  }, [id, asking, poll])

  useEffect(() => { jobStatus().then(setAgent).catch(() => setAgent(null)) }, [])

  // tải video khi xong (blob vì cần header đăng nhập)
  const ready = job?.status === 'DONE' && job.hasVideo
  const stamp = job?.updatedAt
  useEffect(() => {
    if (!ready) return
    let u: string | null = null, stop = false
    videoUrl(id).then((x) => { if (stop) URL.revokeObjectURL(x); else { u = x; setUrl(x) } }).catch(() => setUrl(null))
    return () => { stop = true; if (u) URL.revokeObjectURL(u); setUrl(null) }
  }, [id, ready, stamp])

  // ảnh tĩnh và giọng chờ duyệt: tải blob (route cần đăng nhập), bỏ khi rời trạng thái duyệt
  const review = job?.status === 'REVIEW'
  const is3d = job?.style === 'ban-do-3d'
  const stillKey = review ? job.stills.join('|') : ''
  const hasVoice = review && job.hasVoice
  useEffect(() => {
    if (!review) return
    let stop = false
    const made: string[] = []
    const keep = (u: string) => { if (stop) revoke(u); else made.push(u); return u }
    const names = stillKey ? stillKey.split('|') : []
    Promise.all(names.map(async (n) => [n, keep(await stillUrl(id, n))] as const))
      .then((pairs) => { if (!stop) setStillSrc(Object.fromEntries(pairs)) }).catch(() => {})
    if (hasVoice) voiceUrl(id).then((u) => { keep(u); if (!stop) setVoice(u) }).catch(() => {})
    return () => { stop = true; made.forEach(revoke); setStillSrc({}); setVoice(null) }
  }, [id, review, stillKey, hasVoice])

  const approve = async () => {
    setApproving(true); setNote('')
    try {
      setJob(await approveJob(id))
      setPoll((n) => n + 1)
    } catch (e) {
      setNote(e instanceof ApiError ? e.message : String(e))
    } finally {
      setApproving(false)
    }
  }

  // tên ảnh "012.50.jpg" là giây 12,5 của video
  const secOf = (name: string) => parseFloat(name).toLocaleString(lang === 'vi' ? 'vi-VN' : 'en-US', { maximumFractionDigits: 1 })
  const shown = review && job.stills.length ? (pick && job.stills.includes(pick) ? pick : job.stills[0]) : null

  const sendAsk = async () => {
    if (!ask.trim()) return
    setAsking(true); setNote('')
    try {
      const r = await agentEdit(id, ask.trim())
      setAsk(''); setNote(t('job.agentCharged', { n: r.charged }))
      setAgent((a) => (a ? { ...a, credits: a.credits - r.charged } : a))
    } catch (e) {
      setNote(e instanceof ApiError ? e.message : String(e))
    } finally {
      setAsking(false)
    }
  }

  const head = !job ? '' : job.status === 'REVIEW' ? t('job.review') : job.status === 'DONE' ? t('job.done') : job.status === 'FAILED' ? t('job.failed') : job.status === 'QUEUED' ? t('job.queued') : t('job.running')

  return (
    <div className="mx-auto max-w-5xl px-4 pb-24 pt-8 md:px-6">
      <Link to="/" className="inline-flex items-center gap-1.5 text-sm text-fg-2 hover:text-fg"><ArrowLeft size={14} /> {t('job.back')}</Link>

      {err && !job && <p role="alert" className="mt-8 text-sm text-danger">{err}</p>}

      <div className="mt-6 grid gap-8 md:grid-cols-[minmax(0,360px)_1fr]">
        {/* khung dọc 9:16 */}
        <div className="mx-auto w-full max-w-[360px]">
          <div className="relative aspect-[9/16] overflow-hidden rounded-[22px] bg-surface-2 shadow-[inset_0_0_0_1px_var(--border-strong)]">
            {shown ? (
              stillSrc[shown]
                ? <img src={stillSrc[shown]} alt={t('job.stillBig', { s: secOf(shown) })} className="h-full w-full object-cover" />
                : <Skeleton className="absolute inset-0" />
            ) : url ? (
              <video src={url} controls autoPlay muted playsInline className="h-full w-full object-cover" aria-label={t('job.title')} />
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
        </div>

        <div>
          <h1 className="text-2xl font-semibold tracking-tight">{head || <Skeleton className="h-7 w-48" />}</h1>
          {review && job && (
            <div>
              <p className="mt-2 max-w-[60ch] text-sm leading-relaxed text-fg-2">{t('job.reviewHint')}</p>
              <ul aria-label={t('job.stills')} className="mt-5 grid grid-cols-4 gap-2 sm:grid-cols-6">
                {job.stills.map((n) => {
                  const on = n === shown
                  const label = t('job.stillAt', { s: secOf(n) })
                  return (
                    <li key={n}>
                      <button type="button" aria-label={label} aria-pressed={on} onClick={() => setPick(n)}
                        className={cx('block w-full rounded-[10px] text-left transition-transform active:scale-[0.98]', !on && 'opacity-80 hover:opacity-100')}>
                        <span className={cx('relative block aspect-[9/16] overflow-hidden rounded-[10px] bg-surface-2', on ? 'ring-2 ring-cyan' : 'shadow-[inset_0_0_0_1px_var(--border)]')}>
                          {stillSrc[n] ? <img src={stillSrc[n]} alt={label} className="h-full w-full object-cover" /> : <Skeleton className="absolute inset-0" />}
                        </span>
                        <span className={cx('num mt-1 block text-[11px]', on ? 'text-fg' : 'text-fg-3')}>{secOf(n)} s</span>
                      </button>
                    </li>
                  )
                })}
              </ul>
              {job.hasVoice && (
                <div className="mt-6">
                  <h2 className="text-sm font-semibold">{t('job.voice')}</h2>
                  {voice ? <audio src={voice} controls preload="metadata" className="mt-2 w-full" /> : <Skeleton className="mt-2 h-10 w-full" />}
                </div>
              )}
              <div className="mt-6 flex flex-wrap gap-2">
                <Button disabled={approving} onClick={() => void approve()}><CheckCircle size={16} weight="bold" /> {approving ? t('job.approving') : t('job.approve')}</Button>
                <Button variant="subtle" onClick={() => nav(`/?tu=${encodeURIComponent(id)}`)}><PencilSimple size={16} /> {t('job.editPrompt')}</Button>
              </div>
              {note && <p role="alert" className="mt-3 text-sm text-danger">{note}</p>}
            </div>
          )}
          {ready && (
            <div className="mt-5 flex flex-wrap gap-2">
              <a href={url ?? undefined} download={`skyreel-${id}.mp4`} aria-disabled={!url}
                className={cx('inline-flex h-10 items-center gap-2 rounded-ctl bg-cyan px-4 text-sm font-semibold text-navy transition-transform active:scale-[0.98]', !url && 'pointer-events-none opacity-60')}>
                <DownloadSimple size={16} weight="bold" /> {url ? t('job.download') : t('job.loading')}
              </a>
              {!is3d && <Link to={`/video/${id}/sua`} className="inline-flex h-10 items-center gap-2 rounded-ctl px-4 text-sm font-medium text-fg shadow-[inset_0_0_0_1px_var(--border-strong)] transition-colors hover:bg-surface-2 active:scale-[0.98]">
                <PencilSimple size={16} /> {t('job.openEditor')}
              </Link>}
            </div>
          )}
          {job?.status === 'FAILED' && <Button className="mt-5" variant="subtle" onClick={() => nav(is3d ? `/?tu=${encodeURIComponent(id)}` : '/')}>{t('job.retry')}</Button>}

          {job && !is3d && !review && job.status !== 'QUEUED' && job.status !== 'RUNNING' && job.spec && (
            <section className="mt-8 rounded-xl bg-surface-2 p-5 shadow-[inset_0_0_0_1px_var(--border)]">
              <div className="flex items-center justify-between gap-3">
                <h2 className="text-sm font-semibold">{t('job.agentTitle')}</h2>
                {agent?.agentAi && <span className="num text-xs text-fg-3">{agent.unlimited ? t('credits.unlimited') : t('job.credits', { n: agent.credits })}</span>}
              </div>
              {agent?.agentAi ? (
                <div className="mt-3 flex gap-2">
                  <label htmlFor="ask" className="sr-only">{t('job.agentTitle')}</label>
                  <input id="ask" value={ask} onChange={(e) => setAsk(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') void sendAsk() }}
                    placeholder={t('job.agentPh')} maxLength={2000}
                    className="h-10 min-w-0 flex-1 rounded-ctl bg-surface-3 px-3 text-sm text-fg placeholder:text-fg-3 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan" />
                  <Button disabled={asking || !ask.trim()} onClick={() => void sendAsk()}><PaperPlaneRight size={15} /> {t('job.agentSend')}</Button>
                </div>
              ) : (
                <p className="mt-2 text-sm text-fg-2">{t('job.agentOff')}</p>
              )}
              {note && <p className="mt-2 text-xs text-fg-2">{note}</p>}
            </section>
          )}

          {job?.status === 'DONE' && !is3d && job.spec && (
            <RoomBoxes key={job.updatedAt} job={job} onSaved={(j) => { setJob(j); setPoll((n) => n + 1) }} />
          )}

          {job && (
            <details className="mt-8 text-sm">
              <summary className="cursor-pointer text-fg-2 hover:text-fg">{t('job.promptUsed')}</summary>
              <pre className="mt-3 whitespace-pre-wrap rounded-xl bg-surface-2 p-4 font-sans text-[13px] leading-relaxed text-fg-2">{job.prompt}</pre>
            </details>
          )}
        </div>
      </div>
    </div>
  )
}
