import type { CameraKey, Easing, MapScene } from '../api/types'

/** MapLibre: FOV dọc 36,87°, tile 512px → mét/pixel = 78271,517 · cos(lat) / 2^zoom. */
const MPP0 = 78271.517
const HALF_FOV_TAN = Math.tan(((36.87 / 2) * Math.PI) / 180)
const rad = (d: number) => (d * Math.PI) / 180
const clampPitch = (p: number) => Math.min(85, Math.max(0, p))

export function altitudeToZoom(altitudeM: number, lat: number, viewportHeightPx: number, pitchDeg: number): number {
  const camPx = viewportHeightPx / 2 / HALF_FOV_TAN
  return Math.log2((camPx * MPP0 * Math.cos(rad(lat)) * Math.cos(rad(clampPitch(pitchDeg)))) / Math.max(1, altitudeM))
}

export function zoomToAltitude(zoom: number, lat: number, viewportHeightPx: number, pitchDeg: number): number {
  const camPx = viewportHeightPx / 2 / HALF_FOV_TAN
  return (camPx * MPP0 * Math.cos(rad(lat)) * Math.cos(rad(clampPitch(pitchDeg)))) / 2 ** zoom
}

export function ease(e: Easing, x: number): number {
  const t = Math.min(1, Math.max(0, x))
  if (e === 'easeInOut') return t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2
  if (e === 'fast') return t * t
  return t
}

const lerp = (a: number, b: number, t: number) => a + (b - a) * t
const norm = (b: number) => ((b % 360) + 360) % 360

export function lerpBearing(a: number, b: number, t: number): number {
  let d = norm(b) - norm(a)
  if (d > 180) d -= 360
  if (d < -180) d += 360
  const r = norm(norm(a) + d * t)
  return r > 360 - 1e-9 ? 0 : r
}

/** Nội suy camera tại thời điểm tính từ đầu cảnh. Độ cao nội suy theo log để chuyển động đều mắt. */
export function cameraAt(scene: MapScene, tLocal: number): CameraKey {
  const keys = [...scene.keys].sort((a, b) => a.t - b.t)
  if (keys.length === 0) throw new Error('Cảnh bản đồ chưa có keyframe')
  if (tLocal <= keys[0].t) return { ...keys[0], t: tLocal }
  const last = keys[keys.length - 1]
  if (tLocal >= last.t) return { ...last, t: tLocal }
  let i = 0
  while (i < keys.length - 2 && tLocal > keys[i + 1].t) i++
  const a = keys[i]
  const b = keys[i + 1]
  const k = ease(scene.easing, (tLocal - a.t) / Math.max(1e-6, b.t - a.t))
  return {
    t: tLocal,
    center: [lerp(a.center[0], b.center[0], k), lerp(a.center[1], b.center[1], k)],
    altitude: Math.exp(lerp(Math.log(Math.max(1, a.altitude)), Math.log(Math.max(1, b.altitude)), k)),
    pitch: lerp(a.pitch, b.pitch, k),
    bearing: lerpBearing(a.bearing, b.bearing, k),
  }
}

/** Độ cao lấy mẫu đều trong một cảnh, dùng vẽ đường độ cao trên clip. */
export function altitudeProfile(scene: MapScene, samples: number): number[] {
  const n = Math.max(2, samples)
  return Array.from({ length: n }, (_, i) => cameraAt(scene, (scene.duration * i) / (n - 1)).altitude)
}
