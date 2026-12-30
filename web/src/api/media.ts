import { create } from 'zustand'
import { probe, thumbs } from '../lib/mediaInfo'
import { del, get, set, stores, uid, values } from './db'
import type { Project } from './types'
import { videoUrl } from './videoJobs'

/**
 * Video và nhạc dùng trong editor. Tệp khách tải lên nằm trong kho của trình duyệt;
 * video SkyReel đã làm chỉ ghi mã, khi mở mới tải từ máy chủ.
 */
export const MAX_MEDIA_BYTES = 300 * 1024 * 1024
export type MediaKind = 'video' | 'audio'
export interface MediaFile {
  id: string
  projectId: string
  name: string
  kind: MediaKind
  job?: string
  blob?: Blob
  duration: number
  width: number
  height: number
  createdAt: number
}
export class MediaError extends Error {
  code: 'big' | 'open' | 'full'
  constructor(code: 'big' | 'open' | 'full') { super(code); this.code = code }
}

/** Tệp đang mở trong phiên này: địa chỉ phát và khung hình nhỏ. */
interface Live { state: 'loading' | 'ready' | 'error'; url?: string; thumbs?: string[]; file?: MediaFile }
export const useMediaFiles = create<Record<string, Live>>(() => ({}))
const patch = (id: string, p: Partial<Live>) => useMediaFiles.setState((s) => ({ [id]: { ...(s[id] ?? { state: 'loading' }), ...p } }))

/** Lấy khung hình lần lượt từng video để máy yếu không bị nghẽn. */
let line: Promise<unknown> = Promise.resolve()
function ready(file: MediaFile, url: string) {
  patch(file.id, { state: 'ready', url, file })
  if (file.kind === 'video') line = line.then(async () => patch(file.id, { thumbs: await thumbs(url, file.duration).catch(() => []) }))
}

async function read(kind: MediaKind, url: string) {
  try { return await probe(kind, url) } catch { URL.revokeObjectURL(url); throw new MediaError('open') }
}
async function keep(file: MediaFile, url: string) {
  try { await set(file.id, file, stores.media) } catch { URL.revokeObjectURL(url); throw new MediaError('full') }
  ready(file, url)
  return file
}

export async function addMediaFile(projectId: string, f: File, kind: MediaKind): Promise<MediaFile> {
  if (f.size > MAX_MEDIA_BYTES) throw new MediaError('big')
  const url = URL.createObjectURL(f)
  return keep({ id: uid('m_'), projectId, name: f.name, kind, blob: f, ...(await read(kind, url)), createdAt: Date.now() }, url)
}

/** Video SkyReel đã làm. Thêm lại cùng một video vào cùng dự án thì dùng lại, không tải lần nữa. */
export async function addMediaJob(projectId: string, job: string, name: string): Promise<MediaFile> {
  const have = (await values<MediaFile>(stores.media)).find((m) => m.job === job && m.projectId === projectId)
  if (have) { void openMedia(have.id); return have }
  const url = await videoUrl(job)
  return keep({ id: uid('m_'), projectId, name, kind: 'video', job, ...(await read('video', url)), createdAt: Date.now() }, url)
}

const opening = new Map<string, Promise<void>>()
/** Mở một tệp để phát; gọi nhiều lần vẫn chỉ mở một lần. Tệp lỗi thì gọi lại sẽ thử lại. */
export function openMedia(id: string): Promise<void> {
  if (useMediaFiles.getState()[id]?.state === 'ready') return Promise.resolve()
  const run = opening.get(id) ?? (async () => {
    patch(id, { state: 'loading' })
    try {
      const file = await get<MediaFile>(id, stores.media)
      if (!file) throw new Error('mất tệp')
      ready(file, file.job ? await videoUrl(file.job) : URL.createObjectURL(file.blob!))
    } catch { patch(id, { state: 'error' }) } finally { opening.delete(id) }
  })()
  opening.set(id, run)
  return run
}

export const mediaIdsOf = (p: Project) => [...new Set([...p.scenes.flatMap((s) => (s.kind === 'video' ? [s.mediaId] : [])), ...p.audio.flatMap((a) => (a.mediaId ? [a.mediaId] : []))])]

/** Tệp của dự án, kể cả tệp dùng chung với dự án gốc khi nhân bản. */
export async function listMedia(p: Project): Promise<MediaFile[]> {
  const used = new Set(mediaIdsOf(p))
  return (await values<MediaFile>(stores.media)).filter((m) => m.projectId === p.id || used.has(m.id)).sort((a, b) => b.createdAt - a.createdAt)
}

export async function deleteMedia(id: string) {
  const live = useMediaFiles.getState()[id]
  if (live?.url) URL.revokeObjectURL(live.url)
  useMediaFiles.setState((s) => { const { [id]: _bỏ, ...rest } = s; return rest }, true)
  await del(id, stores.media)
}

/** Xoá dự án thì xoá tệp của nó, trừ tệp dự án khác còn dùng (bản nhân bản). */
export async function deleteMediaOf(projectId: string, others: Project[]) {
  const keepIds = new Set(others.filter((p) => p.id !== projectId).flatMap(mediaIdsOf))
  for (const m of await values<MediaFile>(stores.media)) if (m.projectId === projectId && !keepIds.has(m.id)) await deleteMedia(m.id)
}
