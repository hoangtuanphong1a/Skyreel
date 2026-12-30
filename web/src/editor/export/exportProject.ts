import { getAsset } from '../../api/assets'
import { apiForm } from '../../api/http'
import { useMediaFiles } from '../../api/media'
import type { Project } from '../../api/types'
import { jobStatus, type VideoJob } from '../../api/videoJobs'
import { frameSize } from '../../lib/aspects'
import { projectDuration } from '../timeline'
import { buildEdit, type Lanes, type Res } from './build'
import { cardPng, markPng, photoJpg } from './card'

/** Gửi dự án lên máy chủ để dựng MP4. Trả về video mới, xem tiến độ ở /video/:id. tc dịch nhãn mẫu như lúc xem thử. */
export async function exportProject(p: Project, opts: { res: Res; lanes: Lanes; watermark: boolean; tc: (s: string) => string }): Promise<VideoJob> {
  const live = useMediaFiles.getState(), jobs = Object.fromEntries(Object.entries(live).map(([id, m]) => [id, { job: m.file?.job, width: m.file?.width, height: m.file?.height }]))
  const { edit, files } = buildEdit(p, jobs, opts.lanes, opts.res)
  const [W, H] = frameSize(p.aspect).map((v) => (opts.res === '720p' ? (v * 2) / 3 : v))
  const form = new FormData(), send: [Blob, string][] = []
  for (const [i, f] of files.entries()) {
    if ('media' in f) { const m = live[f.media].file!; send.push([m.blob!, m.name]) }
    else if ('photo' in f) { const a = await getAsset(f.photo); if (!a) throw new Error('photo'); const s = p.scenes.find((x) => x.id === f.scene); send.push([await photoJpg(a.blob, W, H, s?.kind === 'photo' ? s : undefined), a.name]) }
    else {
      const t = p.texts.find((x) => x.id === f.text)!, c = await cardPng(t, opts.tc(t.text), t.sub && opts.tc(t.sub), W, H)
      Object.assign(edit.texts.find((x) => x.file === i)!, { x: c.x, y: c.y, rise: c.rise })
      send.push([c.blob, 'chu.png'])
    }
  }
  if (opts.watermark) {
    const m = await markPng(W, H)
    edit.texts.push({ file: send.push([m.blob, 'logo.png']) - 1, start: 0, end: projectDuration(p), x: m.x, y: m.y, rise: 0 })
  }
  form.append('edit', JSON.stringify(edit)); form.append('name', p.name)
  for (const [b, name] of send) form.append('files', b, name)
  await jobStatus() // phiên hết hạn thì làm mới ở lời gọi nhỏ này, khỏi gửi tệp lớn hai lần
  return apiForm<VideoJob>('/video-jobs/cat-ghep', form)
}
