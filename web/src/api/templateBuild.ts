import type { Feature, Geometry, Position } from 'geojson'
import { uid } from './db'
import type {
  AudioItem, Aspect, VideoCategory, CameraKey, Easing, Landing, LandingStyle, LngLat, MapScene, Overlay, PhotoScene, ProjectBody, Scene, TextAnchor, TextItem,
} from './types'

/** Toạ độ trong mẫu lưu dạng độ lệch [dLng, dLat] so với tâm dự án. */
export type Offset = [number, number]

export interface RelKey extends Omit<CameraKey, 'center'> { offset: Offset }
export type RelMapScene = Omit<MapScene, 'id' | 'start' | 'keys'> & { keys: RelKey[] }
export type RelPhotoScene = Omit<PhotoScene, 'id' | 'start'>
export type RelScene = RelMapScene | RelPhotoScene
export type RelOverlay = Omit<Overlay, 'id'>
export type RelText = Omit<TextItem, 'id' | 'anchor'> & { anchor: { type: 'geo'; offset: Offset } | { type: 'screen'; x: number; y: number } }
export type RelAudio = Omit<AudioItem, 'id'>

export interface TemplateDef {
  id: string
  /** mặc định 'bds' */
  category?: VideoCategory
  name: string
  description: string
  previewImage: string
  tags: string[]
  aspect?: Aspect
  /** các cảnh xếp liền nhau theo thứ tự trên V1 */
  scenes: RelScene[]
  overlays: RelOverlay[]
  texts: RelText[]
  audio: RelAudio[]
  landingStyle?: LandingStyle
}

const shift = (c: LngLat, o: Offset): LngLat => [round6(c[0] + o[0]), round6(c[1] + o[1])]
const round6 = (n: number) => Math.round(n * 1e6) / 1e6

function shiftCoords(coords: unknown, c: LngLat): unknown {
  if (Array.isArray(coords) && typeof coords[0] === 'number') {
    const p = coords as Position
    return [round6(p[0] + c[0]), round6(p[1] + c[1]), ...p.slice(2)]
  }
  return (coords as unknown[]).map((x) => shiftCoords(x, c))
}

export function shiftFeature(f: Feature, c: LngLat): Feature {
  const g = f.geometry as Geometry & { coordinates?: unknown }
  if (!g || g.type === 'GeometryCollection') return structuredClone(f)
  return { ...structuredClone(f), geometry: { ...g, coordinates: shiftCoords(g.coordinates, c) } as Geometry }
}

/** Ranh giới cảnh bản đồ cuối / cảnh ảnh đầu; null nếu thiếu một loại. */
export function deriveLanding(scenes: Scene[], prev?: Landing | null, style: LandingStyle = 'clouds'): Landing | null {
  const sorted = [...scenes].sort((a, b) => a.start - b.start)
  const firstPhoto = sorted.findIndex((s) => s.kind === 'photo')
  if (firstPhoto <= 0) return null
  if (!sorted.slice(0, firstPhoto).some((s) => s.kind === 'map')) return null
  const t = sorted[firstPhoto].start
  return { t, style: prev?.style ?? style, duration: prev?.duration ?? 0.6 }
}

export function instantiate(def: TemplateDef, center: LngLat): ProjectBody {
  let cursor = 0
  const scenes: Scene[] = def.scenes.map((s) => {
    const start = cursor
    cursor = round6(cursor + s.duration)
    if (s.kind === 'map') {
      const keys: CameraKey[] = s.keys.map(({ offset, ...k }) => ({ ...k, center: shift(center, offset) }))
      return { ...s, id: uid('sc_'), start, keys, easing: s.easing as Easing }
    }
    return { ...s, id: uid('sc_'), start }
  })
  const overlays: Overlay[] = def.overlays.map((o) => ({ ...o, id: uid('ov_'), geojson: shiftFeature(o.geojson, center) }))
  const texts: TextItem[] = def.texts.map((t) => {
    const anchor: TextAnchor = t.anchor.type === 'geo' ? { type: 'geo', at: shift(center, t.anchor.offset) } : { ...t.anchor }
    return { ...t, id: uid('tx_'), anchor }
  })
  const audio: AudioItem[] = def.audio.map((a) => ({ ...a, id: uid('au_') }))
  return {
    schemaVersion: 1,
    center,
    aspect: def.aspect ?? '9:16',
    templateId: def.id,
    scenes,
    overlays,
    texts,
    audio,
    landing: deriveLanding(scenes, null, def.landingStyle),
    status: 'draft',
  }
}
