import { ArrowLeft, DownloadSimple, FilmSlate, PaperPlaneRight, PencilSimple, WarningCircle } from '@phosphor-icons/react'
import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { ApiError } from '../api/http'
import { agentEdit, getJob, isWorking, jobStatus, videoUrl, type VideoJob } from '../api/videoJobs'
import { RoomBoxes } from '../components/RoomBoxes'
import { useT } from '../i18n'
import { cx } from '../lib/format'
import { Button } from '../ui/Button'
import { Skeleton } from '../ui/Skeleton'

/** Trang một video: tiến độ thật từ server, phát + tải MP4, nhờ agent sửa (khi server bật). */
export function VideoJobPage() {
  const { id = '' } = useParams()
  const nav = useNavigate()
  const { t } = useT()
  const [job, setJob] = useState<VideoJob | null>(null)
  const [err, setErr] = useState('')
  const [url, setUrl] = useState<string | null>(null)
  const [agent, setAgent] = useState<{ agentAi: boolean; credits: number; unlimited?: boolean } | null>(null)
  const [ask, setAsk] = useState('')
  const [asking, setAsking] = useState(false)
  const [note, setNote] = useState('')
  const [poll, setPoll] = useState(0)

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

  const head = !job ? '' : job.status === 'DONE' ? t('job.done') : job.status === 'FAILED' ? t('job.failed') : job.status === 'QUEUED' ? t('job.queued') : t('job.running')

  return (
    <div className="mx-auto max-w-5xl px-4 pb-24 pt-8 md:px-6">
      <Link to="/" className="inline-flex items-center gap-1.5 text-sm text-fg-2 hover:text-fg"><ArrowLeft size={14} /> {t('job.back')}</Link>

      {err && !job && <p role="alert" className="mt-8 text-sm text-danger">{err}</p>}

      <div className="mt-6 grid gap-8 md:grid-cols-[minmax(0,360px)_1fr]">
        {/* khung dọc 9:16 */}
        <div className="mx-auto w-full max-w-[360px]">
          <div className="relative aspect-[9/16] overflow-hidden rounded-[22px] bg-surface-2 shadow-[inset_0_0_0_1px_var(--border-strong)]">
            {url ? (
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
          {ready && (
            <div className="mt-5 flex flex-wrap gap-2">
              <a href={url ?? undefined} download={`skyreel-${id}.mp4`} aria-disabled={!url}
                className={cx('inline-flex h-10 items-center gap-2 rounded-ctl bg-cyan px-4 text-sm font-semibold text-navy transition-transform active:scale-[0.98]', !url && 'pointer-events-none opacity-60')}>
                <DownloadSimple size={16} weight="bold" /> {url ? t('job.download') : t('job.loading')}
              </a>
              <Link to={`/video/${id}/sua`} className="inline-flex h-10 items-center gap-2 rounded-ctl px-4 text-sm font-medium text-fg shadow-[inset_0_0_0_1px_var(--border-strong)] transition-colors hover:bg-surface-2 active:scale-[0.98]">
                <PencilSimple size={16} /> {t('job.openEditor')}
              </Link>
            </div>
          )}
          {job?.status === 'FAILED' && <Button className="mt-5" variant="subtle" onClick={() => nav('/')}>{t('job.retry')}</Button>}

          {job && job.status !== 'QUEUED' && job.status !== 'RUNNING' && job.spec && (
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

          {job?.status === 'DONE' && job.spec && (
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
