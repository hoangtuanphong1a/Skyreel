import type { CameraKey, MapScene, Overlay, Project, Scene, TextItem } from '../../api/types'
import { cameraAt } from '../camera'
import { sceneAt } from '../timeline'

export interface Frame {
  scene: Scene | null
  localT: number
  /** 0..1 trong cửa sổ chuyển cảnh hạ cánh, null nếu ngoài */
  landingProgress: number | null
  visibleTexts: TextItem[]
  visibleOverlays: Overlay[]
}

const inside = (t: number, i: { start: number; duration: number }) => t >= i.start && t < i.start + i.duration

export function frameAt(p: Project, t: number): Frame {
  const scene = sceneAt(p, t)
  let landingProgress: number | null = null
  if (p.landing && p.landing.style !== 'cut' && p.landing.duration > 0) {
    const a = p.landing.t - p.landing.duration / 2
    const x = (t - a) / p.landing.duration
    if (x > 0 && x < 1) landingProgress = x
  }
  return {
    scene,
    localT: scene ? Math.min(scene.duration, Math.max(0, t - scene.start)) : 0,
    landingProgress,
    visibleTexts: p.texts.filter((x) => inside(t, x)),
    visibleOverlays: p.overlays.filter((x) => inside(t, x)),
  }
}

/** Chuyển động ảnh tĩnh: trả transform CSS theo tiến độ 0..1. */
export function photoTransform(motion: string, k: number, speed = 1): string {
  const e = Math.min(1, Math.max(0, k))
  const amt = 0.18 * speed
  switch (motion) {
    case 'pullOut': return `scale(${1 + amt - amt * e})`
    case 'pan': return `scale(${1.12 + amt / 3}) translateX(${(-5 + 10 * e) * speed}%)`
    case 'flyThrough': return `scale(${1 + amt * 2 * e * e}) translateY(${-2 * e}%)`
    case 'still': return 'none'
    default: return `scale(${1 + amt * e})`
  }
}

export interface LandingVisual {
  /** transform CSS cho cả sân khấu (bản đồ hoặc ảnh) */
  transform: string
  /** độ đục lớp phủ 0..1 */
  veil: number
  veilKind: 'cloud' | 'dark' | null
}

/** Hiệu ứng chuyển vào nhà theo tiến độ 0..1 (spec 13.2). Nửa đầu là bản đồ, nửa sau là ảnh. */
export function landingVisual(style: string, p: number | null): LandingVisual {
  const none: LandingVisual = { transform: 'none', veil: 0, veilKind: null }
  if (p === null) return none
  const k = Math.min(1, Math.max(0, p))
  const bell = Math.sin(Math.PI * k)
  switch (style) {
    case 'clouds':
      return { transform: k < 0.5 ? `scale(${1 + k * 0.4})` : `scale(${1.2 - (k - 0.5) * 0.4})`, veil: bell, veilKind: 'cloud' }
    case 'zoomPhoto':
      return { transform: k < 0.5 ? `scale(${1 + k * 3})` : `scale(${1.15 - (k - 0.5) * 0.3})`, veil: bell * 0.85, veilKind: 'dark' }
    case 'flip':
      return { transform: `perspective(1200px) rotateY(${(k < 0.5 ? k : k - 1) * 180}deg)`, veil: 0, veilKind: null }
    default:
      return none
  }
}

/** Hiệu ứng vào/ra của thẻ theo thời điểm, không phụ thuộc rAF nên tua tới đâu cũng đúng. */
export function cardMotion(enter: 'pop' | 'slide' | 'fade', t: number, item: { start: number; duration: number }): { opacity: number; transform: string } {
  const kin = Math.min(1, Math.max(0, (t - item.start) / 0.45))
  const kout = Math.min(1, Math.max(0, (item.start + item.duration - t) / 0.25))
  const e = 1 - (1 - kin) ** 3
  const opacity = Math.min(kin, kout) // tuyến tính, đúng như bộ lọc fade của bản xuất
  if (enter === 'pop') return { opacity, transform: `scale(${0.8 + 0.2 * e})` }
  if (enter === 'slide') return { opacity, transform: `translateY(${(1 - e) * 40}%)` }
  return { opacity, transform: 'none' }
}

/** Camera đang thấy tại t: camera kéo tay (nếu có) hoặc nội suy từ keyframe. */
export function cameraNow(p: Project, t: number, live: CameraKey | null): { scene: MapScene; cam: CameraKey } | null {
  const scene = sceneAt(p, t)
  if (!scene || scene.kind !== 'map' || !scene.keys.length) return null
  const local = Math.min(scene.duration, Math.max(0, t - scene.start))
  return { scene, cam: live ? { ...live, t: local } : cameraAt(scene, local) }
}
