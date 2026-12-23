import type { Overlay, Project, Scene, TextItem } from '../../api/types'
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
    default: return `scale(${1 + amt * e})`
  }
}
