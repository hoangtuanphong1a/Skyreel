import { FilmStrip, WarningCircle } from '@phosphor-icons/react'
import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { addMediaJob, listMedia } from '../api/media'
import { createVideoProject, listProjects, saveProject } from '../api/projects'
import { LimitError, type Project } from '../api/types'
import { getJob, jobName } from '../api/videoJobs'
import { dropVideo } from '../editor/source/actions'
import { projectDuration } from '../editor/timeline'
import { useT } from '../i18n'
import { Button } from '../ui/Button'
import { EmptyState } from '../ui/EmptyState'

const exported = (list: Project[], job: string) => list.find((p) => p.exports?.includes(job))
async function using(list: Project[], job: string) {
  for (const p of list) {
    const ids = new Set(p.scenes.flatMap((s) => (s.kind === 'video' ? [s.mediaId] : [])))
    if ((await listMedia(p)).some((m) => m.job === job && ids.has(m.id))) return p
  }
}
async function put(p: Project, job: string, name: string) {
  const m = await addMediaJob(p.id, job, name)
  await saveProject(dropVideo(p, m, projectDuration(p)).project)
}

/**
 * Menu Chỉnh sửa: vào thẳng editor. Mở dự án sửa gần nhất, chưa có dự án nào thì tạo một dự án video trống.
 * ?video=<mã> đưa video đã làm vào editor; ?tu=<mã> quay lại dự án đã xuất ra video đó.
 */
export function OpenEditorPage() {
  const nav = useNavigate()
  const { t, tc } = useT()
  const [q] = useSearchParams()
  const video = q.get('video'), from = q.get('tu')
  const [err, setErr] = useState('')
  const [full, setFull] = useState<{ latest: Project; name: string } | null>(null)
  const started = useRef(false)
  const open = (p: Project) => nav(`/du-an/${p.id}/sua`, { replace: true })

  const run = async () => {
    setErr('')
    try {
      const list = await listProjects()
      if (!video) return open((from && exported(list, from)) || list[0] || (await createVideoProject(t('vid.newProject'))))
      const have = await using(list, video)
      if (have) return open(have)
      const name = jobName(await getJob(video))
      let p: Project
      try { p = await createVideoProject(name) } catch (e) {
        if (!(e instanceof LimitError)) throw e
        setErr(tc(e.message)); setFull({ latest: list[0], name }); return
      }
      await put(p, video, name)
      open(p)
    } catch (e) { setErr(e instanceof Error ? e.message : String(e)) }
  }
  useEffect(() => { if (!started.current) { started.current = true; void run() } })

  const addToLatest = async () => {
    try { await put(full!.latest, video!, full!.name); open(full!.latest) } catch (e) { setErr(e instanceof Error ? e.message : String(e)); setFull(null) }
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-16 md:px-6">
      {err ? (
        <EmptyState icon={<WarningCircle size={22} />} title={full ? err : t('vid.openFail')} hint={full ? t('vid.limitHint') : err}
          action={<div className="flex flex-wrap justify-center gap-2">
            {full ? <Button onClick={() => void addToLatest()}>{t('vid.addTo', { name: full.latest.name })}</Button> : <Button onClick={() => void run()}>{t('common.retry')}</Button>}
            <Link to="/du-an"><Button variant="ghost">{t('editor.backToProjects')}</Button></Link>
          </div>} />
      ) : (
        <div role="status" className="flex flex-col items-center gap-3 py-16 text-sm text-fg-2"><FilmStrip size={26} className="text-accent motion-safe:animate-pulse" />{t('vid.openingEditor')}</div>
      )}
    </div>
  )
}
