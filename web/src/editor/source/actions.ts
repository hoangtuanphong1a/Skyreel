import type { Feature, Polygon } from 'geojson'
import { uid } from '../../api/db'
import type { MediaFile } from '../../api/media'
import type { AudioItem, LngLat, Overlay, PhotoScene, Project, TextItem, VideoScene } from '../../api/types'
import { ASPECTS } from '../../lib/aspects'
import type { RouteResult } from '../../api/geo'
import { chapters, normalize, projectDuration, sceneAt } from '../timeline'

const LAYER_DUR = 4
const r3 = (n: number) => Math.round(n * 1000) / 1000

/** Khoảng hiện của một lớp mới: từ playhead, dài tối đa 4 giây, không vượt cuối video. */
export function layerWindow(p: Project, at: number): { start: number; duration: number } {
  const dur = projectDuration(p) || LAYER_DUR
  const start = r3(Math.max(0, Math.min(at, dur - 1)))
  return { start, duration: r3(Math.max(1, Math.min(LAYER_DUR, dur - start))) }
}

export function addPin(p: Project, name: string, at: LngLat, t: number): { project: Project; id: string } {
  const id = uid('ov_')
  const ov: Overlay = { id, kind: 'pin', name, color: '#00b4d8', ...layerWindow(p, t), geojson: { type: 'Feature', properties: {}, geometry: { type: 'Point', coordinates: at } } }
  return { project: { ...p, overlays: [...p.overlays, ov] }, id }
}

export function addRoute(p: Project, name: string, route: RouteResult, t: number): { project: Project; id: string } {
  const id = uid('ov_')
  const ov: Overlay = {
    id, kind: 'route', name, color: '#00b4d8', width: 5, minutes: route.minutes, estimated: route.estimated,
    ...layerWindow(p, t), geojson: route.line,
  }
  return { project: { ...p, overlays: [...p.overlays, ov] }, id }
}

/** Khu đất hiện suốt chương Trên cao (hoặc cả video nếu không có chương). */
export function addPlot(p: Project, name: string, poly: Feature<Polygon>): { project: Project; id: string } {
  const id = uid('ov_')
  const sky = chapters(p).sky
  const dur = projectDuration(p) || LAYER_DUR
  const [start, end] = sky ?? [0, dur]
  const ov: Overlay = { id, kind: 'plot', name, color: '#00b4d8', start: r3(start), duration: r3(Math.max(1, end - start)), geojson: poly }
  return { project: { ...p, overlays: [...p.overlays, ov] }, id }
}

/**
 * Thả ảnh vào V1 tại thời điểm t: rơi đúng vào cảnh ảnh còn trống thì điền ảnh,
 * không thì chèn cảnh ảnh mới ngay sau cảnh đang ở t (hoặc cuối video).
 */
export function dropPhoto(p: Project, assetId: string, label: string, t: number): { project: Project; id: string } {
  const at = sceneAt(p, t)
  if (at && at.kind === 'photo' && !at.assetId) {
    return { project: { ...p, scenes: p.scenes.map((s) => (s.id === at.id ? { ...at, assetId, label: label || at.label } : s)) }, id: at.id }
  }
  const scene: PhotoScene = { id: uid('sc_'), kind: 'photo', assetId, motion: 'pushIn', speed: 1, label, start: 0, duration: 2.5 }
  const idx = at ? p.scenes.findIndex((s) => s.id === at.id) + 1 : p.scenes.length
  return { project: normalize(p, [...p.scenes.slice(0, idx), scene, ...p.scenes.slice(idx)]), id: scene.id }
}

const nearest = (w: number, h: number) => ASPECTS.reduce((a, b) => (Math.abs(Math.log((b.w / b.h) * (h / w))) < Math.abs(Math.log((a.w / a.h) * (h / w))) ? b : a)).value

/** Thêm video ngay sau cảnh đang ở t. Video đầu tiên của dự án trống quyết định tỉ lệ khung. */
export function dropVideo(p: Project, m: MediaFile, t: number): { project: Project; id: string } {
  const scene: VideoScene = { id: uid('sc_'), kind: 'video', mediaId: m.id, in: 0, srcDur: m.duration, speed: 1, volume: 1, fit: 'contain', label: m.name.replace(/\.\w{2,4}$/, ''), start: 0, duration: m.duration }
  const at = sceneAt(p, t), idx = at ? p.scenes.indexOf(at) + 1 : p.scenes.length
  const base = !p.scenes.length && m.width && m.height ? { ...p, aspect: nearest(m.width, m.height) } : p
  return { project: normalize(base, [...p.scenes.slice(0, idx), scene, ...p.scenes.slice(idx)]), id: scene.id }
}

/** Thêm nhạc hoặc giọng khách tải lên: thay nhãn mẫu nếu có, không thì thêm một đoạn mới. */
export function addSound(p: Project, track: AudioItem['track'], m: MediaFile, t: number): { project: Project; id: string } {
  const same = p.audio.filter((a) => a.track === track), total = projectDuration(p) || m.duration
  const start = track === 'music' && !same.some((a) => a.mediaId) ? 0 : r3(Math.max(0, Math.min(t, total - 0.5)))
  const item: AudioItem = {
    id: uid('it_'), track, source: m.id, mediaId: m.id, in: 0, srcDur: m.duration, label: m.name.replace(/\.\w{2,4}$/, ''), start,
    ...(track === 'music' ? { volume: 0.6, fadeIn: 0.5, fadeOut: 1.5, duration: r3(total - start) } : { volume: 1, fadeIn: 0, fadeOut: 0, duration: m.duration }),
  }
  return { project: { ...p, audio: [...p.audio.filter((a) => a.track !== track || a.mediaId), item] }, id: item.id }
}

/** Gán nhạc (A2) hoặc giọng đọc (A1): thay cái đang có, giữ âm lượng; chưa có thì phủ cả video. */
export function setAudio(p: Project, track: AudioItem['track'], source: string, label: string): Project {
  const cur = p.audio.find((a) => a.track === track)
  if (cur) return { ...p, audio: p.audio.map((a) => (a.id === cur.id ? { ...a, source, label, mediaId: undefined, in: undefined, srcDur: undefined } : a)) }
  const item: AudioItem = { id: uid('it_'), track, source, label, volume: track === 'voice' ? 1 : 0.6, start: 0, duration: projectDuration(p) || 10, fadeIn: 0.5, fadeOut: 1 }
  return { ...p, audio: [...p.audio, item] }
}

/** Nhãn dán: biểu tượng có sẵn hoặc ảnh khách tải lên. */
export function addSticker(p: Project, what: { text: string } | { assetId: string }, t: number): { project: Project; id: string } {
  const id = uid('it_')
  const item: TextItem = { id, kind: 'sticker', text: '', ...what, style: 'bare', enter: 'pop', color: '#00b4d8', anchor: { type: 'screen', x: 0.5, y: 0.4 }, ...layerWindow(p, t) }
  return { project: { ...p, texts: [...p.texts, item] }, id }
}

/** Thẻ số liệu mới theo kiểu thẻ; kiểu ghim gắn vào vị trí dự án trên bản đồ. */
export function addCard(p: Project, style: TextItem['style'], text: string, t: number): { project: Project; id: string } {
  const id = uid('it_')
  const item: TextItem = {
    id, kind: 'stat', text, style, enter: style === 'bare' ? 'fade' : 'pop', color: '#00b4d8',
    anchor: style === 'pin' ? { type: 'geo', at: p.center } : { type: 'screen', x: 0.5, y: 0.7 },
    ...layerWindow(p, t),
  }
  return { project: { ...p, texts: [...p.texts, item] }, id }
}
