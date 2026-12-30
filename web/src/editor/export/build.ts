import type { AudioItem, Backdrop, PhotoMotion, Project, TransKind, VideoScene } from '../../api/types'
import { ratioOf } from '../../lib/aspects'
import { voiceSpans } from '../preview/audioPlayer'
import { boxOf, isPlain, lookMatrix, placed, transAt, type Box } from '../preview/visual'
import { projectDuration } from '../timeline'

/** Đổi dự án sang dạng máy chủ nhận. Giới hạn phải khớp server/src/modules/video-jobs/cat-ghep.ts. */
export const FPS = 30, MAX_CLIPS = 40, MAX_TEXTS = 20, MAX_AUDIO = 10, MAX_UPLOADS = 10, MAX_SECONDS = 600
/** Độ nét cao nhất editor xuất được với gói này (chưa có 4K). */
export const topRes = (all: string[]): Res => (all.includes('1080p') ? '1080p' : '720p')
export type Res = '720p' | '1080p'
export type Lanes = { t1: { hidden: boolean }; a1: { muted: boolean }; a2: { muted: boolean } }

export interface EditClip {
  src: { job: string } | { file: number }
  in: number; out: number; speed: number; volume: number; fit: VideoScene['fit']
  motion?: { kind: PhotoMotion; amount: number }
  color?: number[]
  box?: Box
  backdrop?: Backdrop
  reverse?: boolean
  trans?: { kind: TransKind; duration: number }
}
export interface Edit {
  size: Project['aspect']
  res: Res
  clips: EditClip[]
  /** chỗ đặt (x, y, rise) điền sau khi vẽ xong ảnh chữ */
  texts: { file: number; start: number; end: number; x?: number; y?: number; rise?: number }[]
  audio: { file?: number; job?: string; start: number; duration: number; in: number; volume: number; fadeIn: number; fadeOut: number; loop: boolean; dips?: [number, number][] }[]
}
/** Tệp phải gửi kèm, theo đúng thứ tự: video hoặc nhạc, ảnh (scene = ảnh đã đặt lại khung theo cảnh đó), thẻ chữ. */
export type EditFile = { media: string } | { photo: string; scene?: string } | { text: string }
export type MediaInfo = Record<string, { job?: string; width?: number; height?: number }>

const heard = (p: Project, lanes: Lanes) => p.audio.filter((a) => !(a.track === 'voice' ? lanes.a1 : lanes.a2).muted)
type Uploaded = AudioItem & { mediaId: string }

export function buildEdit(p: Project, media: MediaInfo, lanes: Lanes, res: Res): { edit: Edit; files: EditFile[]; samples: number } {
  const files: EditFile[] = [], index = new Map<string, number>(), total = projectDuration(p)
  const put = (key: string, f: EditFile) => { if (!index.has(key)) index.set(key, files.push(f) - 1); return index.get(key)! }
  const frame = (t: number) => Math.round(t * FPS) / FPS

  const clips = p.scenes.flatMap((s, i): EditClip[] => {
    // mốc cắt tròn theo khung của cả video, không tròn từng đoạn, để chữ và nhạc không lệch dần
    const a = frame(s.start), len = Math.max(1 / FPS, frame(s.start + s.duration) - a)
    if (s.kind === 'map') return []
    const trans = transAt(p, i), extra = { ...(!isPlain(s.look) && { color: lookMatrix(s.look!) }), ...(trans && { trans }) }
    if (s.kind === 'photo') return [{ ...extra, src: { file: placed(s) ? put('s:' + s.id, { photo: s.assetId, scene: s.id }) : put('p:' + s.assetId, { photo: s.assetId }) }, in: 0, out: len, speed: 1, volume: 0, fit: 'cover', motion: { kind: s.motion, amount: 0.18 * s.speed } }]
    const m = media[s.mediaId], job = m?.job
    const from = Math.max(0, s.reverse ? s.in + (s.start + s.duration - a - len) * s.speed : s.in + (a - s.start) * s.speed)
    if (placed(s) && m?.width && m.height) Object.assign(extra, { box: boxOf(s, m.width, m.height, ratioOf(p.aspect)), backdrop: s.backdrop ?? 'black' })
    return [{ ...extra, ...(s.reverse && { reverse: true }), src: job ? { job } : { file: put('m:' + s.mediaId, { media: s.mediaId }) }, in: from, out: from + len * s.speed, speed: s.speed, volume: s.volume, fit: s.fit }]
  })
  const texts = lanes.t1.hidden ? [] : p.texts.filter((x) => (x.text.trim() || x.sub?.trim() || x.assetId) && x.start < total - 0.05)
    .map((x) => ({ file: files.push({ text: x.id }) - 1, start: x.start, end: Math.min(x.start + x.duration, total) }))
  const all = heard(p, lanes), real = all.filter((a): a is Uploaded => !!a.mediaId)
  const spans = voiceSpans(p, lanes.a1.muted)
  const audio = real.filter((a) => a.start < total - 0.05).map((a) => ({
    ...(media[a.mediaId]?.job ? { job: media[a.mediaId].job } : { file: put('m:' + a.mediaId, { media: a.mediaId }) }), start: a.start, duration: Math.min(a.duration, total - a.start), in: a.in ?? 0,
    volume: a.volume, fadeIn: a.fadeIn, fadeOut: a.fadeOut, loop: a.track === 'music',
    ...(a.track === 'music' && spans.length && { dips: spans.map(([x, y]): [number, number] => [x - a.start, y - a.start]) }),
  }))
  return { edit: { size: p.aspect, res, clips, texts, audio }, files, samples: all.length - real.length }
}

export type IssueKey = 'empty' | 'map' | 'slot' | 'media' | 'clips' | 'texts' | 'audio' | 'uploads' | 'long'

/** Lý do chưa xuất được. broken là các tệp không mở được trên máy này. */
export function exportIssues(p: Project, broken: Set<string>, media: MediaInfo = {}): { key: IssueKey; n: number }[] {
  const videos = p.scenes.filter((s) => s.kind === 'video'), real = p.audio.filter((a) => a.mediaId)
  const used = new Set([...videos.map((s) => s.mediaId), ...real.map((a) => a.mediaId!)])
  const out: { key: IssueKey; n: number }[] = []
  const add = (key: IssueKey, n: number, bad = n > 0) => { if (bad) out.push({ key, n }) }
  add('empty', 0, !p.scenes.length)
  add('map', p.scenes.filter((s) => s.kind === 'map').length)
  add('slot', p.scenes.filter((s) => s.kind === 'photo' && !s.assetId).length)
  add('media', [...used].filter((id) => broken.has(id)).length)
  add('clips', p.scenes.length, p.scenes.length > MAX_CLIPS)
  add('texts', p.texts.length, p.texts.length > MAX_TEXTS)
  add('audio', real.length, real.length > MAX_AUDIO)
  const uploads = [...used].filter((id) => !media[id]?.job).length
  add('uploads', uploads, uploads > MAX_UPLOADS)
  add('long', MAX_SECONDS, projectDuration(p) > MAX_SECONDS)
  return out
}
