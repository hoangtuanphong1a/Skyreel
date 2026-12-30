import { deriveLanding } from '../api/templateBuild'
import type { AudioItem, CameraKey, MapScene, Overlay, Project, Scene, TextItem, VideoScene } from '../api/types'
import { uid } from '../api/db'
import { cameraAt } from './camera'

export const MIN_DUR = 0.5
export type Track = 'scenes' | 'overlays' | 'texts' | 'audio'
export interface ItemRef { track: Track; id: string }
type Layer = Overlay | TextItem | AudioItem
type AnyItem = Scene | Layer

const r6 = (n: number) => Math.round(n * 1e6) / 1e6

export function itemsOf(p: Project, track: Track): AnyItem[] {
  return p[track] as AnyItem[]
}
export function findItem(p: Project, ref: ItemRef): AnyItem | undefined {
  return itemsOf(p, ref.track).find((i) => i.id === ref.id)
}

/** Độ dài lớn nhất trên dòng thời gian, tính từ chỗ bắt đầu lấy tới hết video gốc. */
const videoMax = (s: VideoScene) => (s.srcDur - s.in) / s.speed
const sceneDur = (s: Scene) => (s.kind === 'video' ? Math.min(Math.max(MIN_DUR, s.duration), videoMax(s)) : Math.max(MIN_DUR, s.duration))
/** Giọng đọc hết tệp là hết; nhạc nền tự lặp nên dài bao nhiêu cũng được. */
const audioMax = (i: Layer) => ('track' in i && i.track === 'voice' && i.srcDur ? i.srcDur - (i.in ?? 0) : Infinity)

/** Xếp V1 liền nhau theo thứ tự hiện tại, rồi tính lại điểm hạ cánh (giữ kiểu/độ dài). */
export function normalize(p: Project, scenes: Scene[] = p.scenes): Project {
  let t = 0
  const packed = scenes.map((s) => {
    const d = r6(sceneDur(s))
    const out = { ...s, start: r6(t), duration: d }
    t += d
    return out
  })
  return { ...p, scenes: packed, landing: deriveLanding(packed, p.landing) }
}

function setLayer(p: Project, track: Exclude<Track, 'scenes'>, id: string, f: (i: Layer) => Layer): Project {
  return { ...p, [track]: (p[track] as Layer[]).map((i) => (i.id === id ? f(i) : i)) }
}

export function moveItem(p: Project, ref: ItemRef, newStart: number): Project {
  const item = findItem(p, ref)
  if (!item) return p
  if (ref.track !== 'scenes') return setLayer(p, ref.track, ref.id, (i) => ({ ...i, start: r6(Math.max(0, newStart)) }))
  // V1: dời = đổi thứ tự theo vị trí tâm clip
  const others = p.scenes.filter((s) => s.id !== ref.id)
  const mid = Math.max(0, newStart) + item.duration / 2
  let idx = others.findIndex((s) => mid < s.start + s.duration / 2 - (s.start > item.start ? item.duration : 0))
  if (idx < 0) idx = others.length
  const next = [...others.slice(0, idx), item as Scene, ...others.slice(idx)]
  return normalize(p, next)
}

export function trimItem(p: Project, ref: ItemRef, edge: 'start' | 'end', t: number): Project {
  const item = findItem(p, ref)
  if (!item) return p
  const end = item.start + item.duration
  if (ref.track === 'scenes') {
    const v = item as Scene
    if (v.kind === 'video' && v.reverse) {
      // phát ngược: mép phải trên dòng thời gian là chỗ bắt đầu trong video gốc
      const last = v.in + v.duration * v.speed
      if (edge === 'start') return normalize(p, p.scenes.map((s) => (s.id === ref.id ? { ...v, duration: Math.max(MIN_DUR, end - t) } : s)))
      const at = r6(Math.min(Math.max(0, last - (t - v.start) * v.speed), Math.max(v.in, last - MIN_DUR * v.speed)))
      return normalize(p, p.scenes.map((s) => (s.id === ref.id ? { ...v, in: at, duration: (last - at) / v.speed } : s)))
    }
    if (v.kind === 'video' && edge === 'start') {
      const last = v.in + v.duration * v.speed
      const at = r6(Math.min(Math.max(0, v.in + (t - v.start) * v.speed), Math.max(v.in, last - MIN_DUR * v.speed)))
      return normalize(p, p.scenes.map((s) => (s.id === ref.id ? { ...v, in: at, duration: (last - at) / v.speed } : s)))
    }
    const d = edge === 'end' ? t - item.start : end - t
    return normalize(p, p.scenes.map((s) => (s.id === ref.id ? { ...s, duration: Math.max(MIN_DUR, d) } : s)))
  }
  return setLayer(p, ref.track, ref.id, (i) => {
    if (edge === 'end') return { ...i, duration: r6(Math.min(Math.max(MIN_DUR, t - i.start), audioMax(i))) }
    const from = 'mediaId' in i && i.mediaId ? (i.in ?? 0) : null
    const min = from !== null && 'track' in i && i.track === 'voice' ? Math.max(0, i.start - from) : 0
    const start = Math.min(Math.max(min, t), end - MIN_DUR)
    return { ...i, start: r6(start), duration: r6(end - start), ...(from !== null && { in: r6(Math.max(0, from + start - i.start)) }) }
  })
}

function splitKeys(s: MapScene, local: number): [CameraKey[], CameraKey[]] {
  const cut = cameraAt(s, local)
  const a = [...s.keys.filter((k) => k.t < local), { ...cut, t: local }]
  const b = [{ ...cut, t: 0 }, ...s.keys.filter((k) => k.t > local).map((k) => ({ ...k, t: r6(k.t - local) }))]
  return [a, b]
}

export function splitAt(p: Project, ref: ItemRef, t: number): Project {
  const item = findItem(p, ref)
  if (!item) return p
  const local = t - item.start
  if (local < MIN_DUR - 1e-9 || item.duration - local < MIN_DUR - 1e-9) return p
  if (ref.track === 'scenes') {
    const s = item as Scene
    let first: Scene, second: Scene
    if (s.kind === 'map') {
      const [ka, kb] = splitKeys(s, local)
      first = { ...s, duration: local, keys: ka }
      second = { ...s, id: uid('sc_'), duration: s.duration - local, keys: kb }
    } else {
      first = { ...s, duration: local }
      second = { ...s, id: uid('sc_'), duration: s.duration - local }
      if ('trans' in second) second.trans = undefined // chuyển cảnh thuộc về đầu cảnh cũ, chỗ vừa cắt thì liền
      if (first.kind === 'video' && first.reverse) first.in = r6(first.in + (s.duration - local) * first.speed)
      else if (second.kind === 'video') second.in = r6(second.in + local * second.speed)
    }
    const idx = p.scenes.findIndex((x) => x.id === s.id)
    return normalize(p, [...p.scenes.slice(0, idx), first, second, ...p.scenes.slice(idx + 1)])
  }
  const list = p[ref.track] as Layer[]
  const idx = list.findIndex((x) => x.id === ref.id)
  const l = item as Layer
  const a = { ...l, duration: r6(local) }
  const b = { ...l, id: uid('it_'), start: r6(t), duration: r6(l.duration - local) }
  if ('mediaId' in b && b.mediaId) b.in = r6((b.in ?? 0) + local)
  return { ...p, [ref.track]: [...list.slice(0, idx), a, b, ...list.slice(idx + 1)] }
}

/** Đổi tốc độ mà vẫn giữ nguyên đoạn lấy từ video gốc. */
export function setSpeed(p: Project, id: string, speed: number): Project {
  return normalize(p, p.scenes.map((s) => (s.id === id && s.kind === 'video' ? { ...s, speed, duration: (s.duration * s.speed) / speed } : s)))
}

export function removeItems(p: Project, refs: ItemRef[]): Project {
  if (!refs.length) return p
  const ids = (track: Track) => new Set(refs.filter((r) => r.track === track).map((r) => r.id))
  const sc = ids('scenes')
  const next: Project = {
    ...p,
    overlays: p.overlays.filter((i) => !ids('overlays').has(i.id)),
    texts: p.texts.filter((i) => !ids('texts').has(i.id)),
    audio: p.audio.filter((i) => !ids('audio').has(i.id)),
  }
  return sc.size ? normalize(next, p.scenes.filter((s) => !sc.has(s.id))) : next
}

/** Dán bản sao: cảnh vào ngay sau cảnh đang ở t; lớp khác bắt đầu từ t, giữ khoảng cách giữa chúng. */
export function pasteItems(p: Project, list: { track: Track; item: AnyItem }[], t: number): { project: Project; refs: ItemRef[] } {
  const copies = list.map((c) => ({ track: c.track, item: { ...structuredClone(c.item), id: uid(c.track === 'scenes' ? 'sc_' : 'it_') } }))
  const scenes = copies.filter((c) => c.track === 'scenes').map((c) => c.item as Scene), layers = copies.filter((c) => c.track !== 'scenes')
  const at = sceneAt(p, t), idx = at ? p.scenes.indexOf(at) + 1 : p.scenes.length, first = Math.min(...layers.map((c) => c.item.start))
  let next: Project = scenes.length ? normalize(p, [...p.scenes.slice(0, idx), ...scenes, ...p.scenes.slice(idx)]) : p
  for (const c of layers) next = { ...next, [c.track]: [...itemsOf(next, c.track), { ...c.item, start: r6(t + c.item.start - first) }] }
  return { project: next, refs: copies.map((c) => ({ track: c.track, id: c.item.id })) }
}

export function duplicateItem(p: Project, ref: ItemRef): Project {
  const item = findItem(p, ref)
  if (!item) return p
  const copy = { ...structuredClone(item), id: uid(ref.track === 'scenes' ? 'sc_' : 'it_') }
  if (ref.track === 'scenes') {
    const idx = p.scenes.findIndex((s) => s.id === ref.id)
    return normalize(p, [...p.scenes.slice(0, idx + 1), copy as Scene, ...p.scenes.slice(idx + 1)])
  }
  const l = copy as Layer
  l.start = r6(item.start + item.duration)
  return { ...p, [ref.track]: [...(p[ref.track] as Layer[]), l] }
}

/** Kéo cờ Hạ cánh: co giãn cảnh bản đồ cuối và cảnh ảnh đầu, tổng độ dài giữ nguyên. */
export function moveLanding(p: Project, t: number): Project {
  if (!p.landing) return p
  const fp = p.scenes.findIndex((s) => s.kind === 'photo')
  if (fp <= 0) return p
  const prev = p.scenes[fp - 1]
  const next = p.scenes[fp]
  const end = next.start + next.duration
  const nt = r6(Math.min(Math.max(t, prev.start + MIN_DUR), end - MIN_DUR, prev.kind === 'video' ? prev.start + videoMax(prev) : Infinity))
  const newPrevDur = nt - prev.start
  const scaledPrev: Scene = prev.kind === 'map'
    ? { ...prev, duration: newPrevDur, keys: prev.keys.map((k) => ({ ...k, t: r6((k.t * newPrevDur) / prev.duration) })) }
    : { ...prev, duration: newPrevDur }
  const scenes = p.scenes.map((s, i) => (i === fp - 1 ? scaledPrev : i === fp ? { ...next, duration: end - nt } : s))
  return normalize(p, scenes)
}

export function projectDuration(p: Project): number {
  const list: AnyItem[] = p.scenes.length ? p.scenes : [...p.overlays, ...p.texts, ...p.audio]
  return r6(list.reduce((m, i) => Math.max(m, i.start + i.duration), 0))
}

export function chapters(p: Project): { sky: [number, number] | null; home: [number, number] | null } {
  const dur = projectDuration(p)
  const hasMap = p.scenes.some((s) => s.kind === 'map')
  const hasPhoto = p.scenes.some((s) => s.kind === 'photo')
  if (p.landing) return { sky: [0, p.landing.t], home: [p.landing.t, dur] }
  if (p.scenes.some((s) => s.kind === 'video')) return { sky: null, home: null }
  return { sky: hasMap && !hasPhoto ? [0, dur] : null, home: hasPhoto ? [0, dur] : null }
}

export function sceneAt(p: Project, t: number): Scene | null {
  return p.scenes.find((s) => t >= s.start && t < s.start + s.duration) ?? (t >= projectDuration(p) && p.scenes.length ? p.scenes[p.scenes.length - 1] : null)
}
