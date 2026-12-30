import { CircleNotch, FilmSlate, Plus, Trash, UploadSimple, WarningCircle } from '@phosphor-icons/react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { addMediaFile, addMediaJob, deleteMedia, listMedia, MediaError, openMedia, useMediaFiles, type MediaFile, type MediaKind } from '../../api/media'
import { jobName, listJobs, type VideoJob } from '../../api/videoJobs'
import { useT } from '../../i18n'
import { cx } from '../../lib/format'
import { thumbs } from '../../lib/mediaInfo'
import { Skeleton } from '../../ui/Skeleton'
import { toast } from '../../ui/Toast'
import { useEditor } from '../store'
import { dropVideo } from './actions'

/** Kiểu dữ liệu kéo thả từ danh sách video sang track V1. */
export const MEDIA_DRAG_TYPE = 'application/x-skyreel-media'

/** Đặt video vào timeline tại playhead (hoặc thời điểm t) rồi chọn nó. */
export function placeVideo(mediaId: string, t?: number) {
  const ed = useEditor.getState(), file = useMediaFiles.getState()[mediaId]?.file
  if (!file || !ed.project) return
  let id = ''
  ed.setPlaying(false)
  ed.apply((p) => { const r = dropVideo(p, file, t ?? ed.playhead); id = r.id; return r.project }, 'Thêm video')
  ed.select([{ track: 'scenes', id }])
  const s = useEditor.getState().project!.scenes.find((x) => x.id === id)!
  ed.setPlayhead(s.start)
  const url = useMediaFiles.getState()[mediaId]?.url
  if (url && !ed.project.cover && !ed.project.coverAssetId) {
    const project = ed.project.id
    void thumbs(url, file.duration, 1, 480).then(([c]) => { if (c && useEditor.getState().project?.id === project) useEditor.getState().setCover(c) }).catch(() => {})
  }
}

export const lengthOf = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`

export function useMediaErrors() {
  const { t } = useT()
  return (e: unknown, name: string) => toast(e instanceof MediaError ? t(`vid.err.${e.code}`, { name }) : e instanceof Error ? e.message : String(e), 'error')
}

/** Vùng bấm hoặc thả tệp video, âm thanh. */
export function MediaDrop({ kind, label, hint, busy, onFiles }: { kind: MediaKind; label: string; hint: string; busy?: boolean; onFiles(f: File[]): void }) {
  const input = useRef<HTMLInputElement>(null)
  const [over, setOver] = useState(false)
  return (
    <>
      <button type="button" disabled={busy} onClick={() => input.current?.click()}
        onDragOver={(e) => { if (e.dataTransfer.types.includes('Files')) { e.preventDefault(); setOver(true) } }} onDragLeave={() => setOver(false)}
        onDrop={(e) => { e.preventDefault(); setOver(false); if (e.dataTransfer.files.length) onFiles([...e.dataTransfer.files]) }}
        className={cx('flex w-full flex-col items-center gap-1 rounded-card border border-dashed px-3 py-3 text-center transition-colors disabled:opacity-60', over ? 'border-accent bg-accent-soft' : 'border-line-strong hover:border-accent')}>
        {busy ? <CircleNotch size={18} className="text-accent motion-safe:animate-spin" /> : <UploadSimple size={18} className="text-accent" />}
        <span className="text-[13px] font-medium text-fg">{label}</span>
        <span className="text-[11px] leading-snug text-fg-3">{hint}</span>
      </button>
      <input ref={input} type="file" hidden multiple aria-label={label} accept={kind === 'video' ? 'video/*,.mkv' : 'audio/*'}
        onChange={(e) => { const f = [...(e.target.files ?? [])]; e.target.value = ''; if (f.length) onFiles(f) }} />
    </>
  )
}

function Row({ thumb, name, sub, action, busy, onAdd, onDelete, deleteLabel, drag }: {
  thumb?: string; name: string; sub: string; action: string; busy?: boolean; onAdd(): void; onDelete?(): void; deleteLabel?: string; drag?: string
}) {
  return (
    <li draggable={!!drag} onDragStart={(e) => { if (drag) { e.dataTransfer.setData(MEDIA_DRAG_TYPE, drag); e.dataTransfer.effectAllowed = 'copy' } }}
      className={cx('flex items-center gap-2 rounded-ctl border border-line bg-surface-2 p-1', drag && 'cursor-grab active:cursor-grabbing')}>
      <span className="grid h-11 w-11 shrink-0 place-items-center overflow-hidden rounded-[4px] bg-surface-3 text-fg-3">
        {thumb ? <img src={thumb} alt="" draggable={false} className="h-full w-full object-cover" /> : <FilmSlate size={18} />}
      </span>
      <span className="flex min-w-0 flex-1 flex-col leading-tight">
        <span title={name} className="truncate text-xs text-fg">{name}</span>
        <small className="truncate text-[11px] tabular-nums text-fg-3">{sub}</small>
      </span>
      {onDelete && <button type="button" aria-label={deleteLabel} title={deleteLabel} onClick={onDelete} className="grid size-7 shrink-0 place-items-center rounded-ctl text-fg-3 hover:bg-surface-3 hover:text-danger"><Trash size={14} /></button>}
      <button type="button" aria-label={action} title={action} disabled={busy} onClick={onAdd} className="grid size-7 shrink-0 place-items-center rounded-full bg-accent text-accent-fg hover:bg-accent-hover disabled:opacity-60">
        {busy ? <CircleNotch size={14} className="motion-safe:animate-spin" /> : <Plus size={14} weight="bold" />}
      </button>
    </li>
  )
}

export function VideoSource() {
  const { t, date } = useT()
  const project = useEditor((s) => s.project)!
  const live = useMediaFiles()
  const [mine, setMine] = useState<MediaFile[]>([])
  const [jobs, setJobs] = useState<VideoJob[] | null>(null)
  const [failed, setFailed] = useState(false)
  const [busy, setBusy] = useState<string | null>(null)
  const fail = useMediaErrors()

  const used = new Set(project.scenes.flatMap((s) => (s.kind === 'video' ? [s.mediaId] : [])))
  const usedKey = [...used].join()
  const reload = useCallback(() => {
    void listMedia(useEditor.getState().project!).then((l) => { const v = l.filter((m) => m.kind === 'video'); setMine(v); v.forEach((m) => void openMedia(m.id)) })
  }, [])
  useEffect(reload, [reload, project.id, usedKey])
  const loadJobs = () => { setFailed(false); listJobs().then((l) => setJobs(l.filter((j) => j.status === 'DONE' && j.hasVideo))).catch(() => setFailed(true)) }
  useEffect(loadJobs, [])

  const upload = async (files: File[]) => {
    setBusy('file')
    for (const f of files) {
      try {
        const m = await addMediaFile(project.id, f, 'video')
        if (useEditor.getState().project?.id === project.id) placeVideo(m.id)
      } catch (e) { fail(e, f.name) }
    }
    setBusy(null); reload()
  }
  const fromJob = async (j: VideoJob) => {
    setBusy(j.id)
    try {
      const m = await addMediaJob(project.id, j.id, jobName(j))
      await openMedia(m.id)
      if (useEditor.getState().project?.id === project.id) placeVideo(m.id)
    } catch (e) { fail(e, jobName(j)) }
    setBusy(null); reload()
  }
  const remove = async (m: MediaFile) => { await deleteMedia(m.id); reload() }
  const h3 = 'px-0.5 text-[11.5px] font-semibold text-fg'

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-auto p-2.5">
      <MediaDrop kind="video" busy={busy === 'file'} label={t('vid.upload')} hint={t('vid.uploadHint')} onFiles={(f) => void upload(f)} />
      {!!mine.length && (
        <section className="flex flex-col gap-1.5">
          <h3 className={h3}>{t('vid.mine')}</h3>
          <ul className="flex flex-col gap-1.5">
            {mine.map((m) => (
              <Row key={m.id} drag={m.id} thumb={live[m.id]?.thumbs?.[0]} name={m.name} sub={live[m.id]?.state === 'error' ? t('vid.lostShort') : lengthOf(m.duration)}
                action={t('vid.add', { name: m.name })} busy={live[m.id]?.state === 'loading'} onAdd={() => placeVideo(m.id)}
                onDelete={used.has(m.id) ? undefined : () => void remove(m)} deleteLabel={t('vid.delete', { name: m.name })} />
            ))}
          </ul>
        </section>
      )}
      <section className="flex flex-col gap-1.5">
        <h3 className={h3}>{t('vid.jobs')}</h3>
        {failed ? (
          <p role="alert" className="flex items-center gap-1.5 text-xs text-fg-2"><WarningCircle size={15} className="text-danger" />{t('vid.jobsErr')}<button type="button" onClick={loadJobs} className="text-accent hover:underline">{t('common.retry')}</button></p>
        ) : !jobs ? <Skeleton className="h-14 w-full" /> : !jobs.length ? <p className="text-xs leading-relaxed text-fg-3">{t('vid.jobsNone')}</p> : (
          <ul className="flex flex-col gap-1.5">
            {jobs.map((j) => <Row key={j.id} name={jobName(j)} sub={date(new Date(j.createdAt).getTime())} action={t('vid.add', { name: jobName(j) })} busy={busy === j.id} onAdd={() => void fromJob(j)} />)}
          </ul>
        )}
      </section>
    </div>
  )
}
