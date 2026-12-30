import type { CSSProperties } from 'react'
import type { Look, LookId, PhotoScene, Placement, Project, Scene, TransKind, VideoScene } from '../../api/types'
import { sceneAt } from '../timeline'

/**
 * Công thức màu, khung hình và chuyển cảnh, dùng chung cho xem thử và bản xuất.
 * Máy chủ nhận số đã tính ở đây (cat-ghep.ts); riêng chuyển cảnh phải khớp bộ lọc xfade của ffmpeg.
 */
export type Visual = PhotoScene | VideoScene
export const isVisual = (s: Scene | null | undefined): s is Visual => s?.kind === 'photo' || s?.kind === 'video'

/* ---------- màu ---------- */

interface Mix { sat?: number; contrast?: number; lift?: number; gain?: [number, number, number]; tint?: [number, number, number] }
/** Kiểu ấm và rõ nét mượn số từ grade.py của bộ công cụ video-use, còn lại tự chỉnh. */
const MIX: Record<LookId, Mix> = {
  none: {},
  warm: { contrast: 1.12, sat: 0.92, lift: -0.01, gain: [1.07, 1, 0.9], tint: [0.01, 0, -0.01] },
  cool: { contrast: 1.05, sat: 0.95, gain: [0.93, 1, 1.09], tint: [-0.01, 0, 0.02] },
  crisp: { contrast: 1.12, sat: 1.08 },
  vivid: { contrast: 1.08, sat: 1.4 },
  film: { contrast: 0.88, sat: 0.8, lift: 0.03, gain: [1.03, 1, 0.94], tint: [0.01, 0.01, 0.03] },
  bright: { contrast: 0.95, sat: 1.05, lift: 0.07 },
  mono: { contrast: 1.1, sat: 0 },
  sepia: { contrast: 1.02, sat: 0, gain: [1.08, 0.96, 0.76], tint: [0.03, 0.01, 0] },
  night: { contrast: 1.1, sat: 0.7, lift: -0.07, gain: [0.82, 0.95, 1.15] },
}
export const LOOKS = Object.keys(MIX) as LookId[]
export const PLAIN: Look = { preset: 'none', strength: 1, bright: 0, contrast: 0, sat: 0, warm: 0 }

type Matrix = number[]
const IDENTITY: Matrix = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0]
/** a trước, b sau */
const chain = (b: Matrix, a: Matrix): Matrix => [0, 1, 2].flatMap((r) => [0, 1, 2, 3].map((c) =>
  b[r * 4] * a[c] + b[r * 4 + 1] * a[4 + c] + b[r * 4 + 2] * a[8 + c] + (c === 3 ? b[r * 4 + 3] : 0)))
function matrixOf({ sat = 1, contrast = 1, lift = 0, gain = [1, 1, 1], tint = [0, 0, 0] }: Mix): Matrix {
  const L = [0.2126, 0.7152, 0.0722]
  const s = [0, 1, 2].flatMap((r) => [...L.map((l, c) => l * (1 - sat) + (r === c ? sat : 0)), 0])
  const g = [0, 1, 2].flatMap((r) => [0, 1, 2, 3].map((c) => (c === 3 ? (0.5 - 0.5 * contrast + lift) * gain[r] + tint[r] : r === c ? contrast * gain[r] : 0)))
  return chain(g, s)
}

export const isPlain = (l?: Look) => !l || ((l.preset === 'none' || !l.strength) && !l.bright && !l.contrast && !l.sat && !l.warm)

/** 12 số: 3 hàng r, g, b; mỗi hàng là hệ số của r, g, b và phần cộng thêm (0..1). */
export function lookMatrix(l: Look): Matrix {
  const p = matrixOf(MIX[l.preset]).map((v, i) => IDENTITY[i] + (v - IDENTITY[i]) * l.strength)
  const own = matrixOf({ sat: 1 + l.sat, contrast: 1 + l.contrast * 0.6, lift: l.bright * 0.3, gain: [1 + l.warm * 0.15, 1, 1 - l.warm * 0.15] })
  return chain(own, p).map((v) => Math.min(2, Math.max(-2, Math.round(v * 1e5) / 1e5)))
}
/** giá trị cho feColorMatrix */
export const svgMatrix = (m: Matrix) => `${[0, 1, 2].map((r) => `${m.slice(r * 4, r * 4 + 3).join(' ')} 0 ${m[r * 4 + 3]}`).join(' ')} 0 0 0 1 0`

/* ---------- khung hình ---------- */

export const STILL: Placement = { zoom: 1, x: 0, y: 0, rotate: 0 }
export const isStill = (p?: Placement) => !p || (p.zoom === 1 && !p.x && !p.y && !p.rotate && !p.flipH && !p.flipV)
/** Cần đặt hình theo số tính tay thay vì để trình duyệt tự canh. */
export const placed = (s: Visual) => !isStill(s.place) || (!!s.backdrop && s.backdrop !== 'black') || (s.kind === 'photo' && s.fit === 'contain')
export const fitOf = (s: Visual) => s.fit ?? 'cover'

export interface Box { w: number; h: number; x: number; y: number; rotate: number; flipH: boolean; flipV: boolean }
/** Cỡ hình theo phần của khung; ratio là rộng / cao của khung. */
export function boxOf(s: Visual, width: number, height: number, ratio: number): Box {
  const p = s.place ?? STILL, own = width / height / ratio // rộng hơn khung thì > 1
  const k = p.zoom * (fitOf(s) === 'cover' ? Math.max(1, 1 / own) : Math.min(1, 1 / own))
  return { w: own * k, h: k, x: p.x, y: p.y, rotate: p.rotate, flipH: !!p.flipH, flipV: !!p.flipV }
}
export const boxStyle = (b: Box): CSSProperties => ({
  position: 'absolute', width: `${b.w * 100}%`, height: `${b.h * 100}%`, left: `${(0.5 + b.x) * 100}%`, top: `${(0.5 + b.y) * 100}%`, maxWidth: 'none', objectFit: 'fill',
  transform: `translate(-50%, -50%) rotate(${b.rotate}deg) scale(${b.flipH ? -1 : 1}, ${b.flipV ? -1 : 1})`,
})

/* ---------- thời gian trong video gốc ---------- */

/** Giây của video gốc ứng với giây thứ local của cảnh. Quá cuối cảnh (đang chồng sang cảnh sau) thì đi tiếp. */
export function sourceAt(s: VideoScene, local: number): number {
  if (s.reverse) return s.in + Math.max(0, s.duration - local) * s.speed
  return Math.min(s.in + Math.max(0, local) * s.speed, Math.max(s.in, s.srcDur - 1 / 30))
}

/* ---------- chuyển cảnh ---------- */

export const TRANS: TransKind[] = ['fade', 'black', 'white', 'slide', 'up', 'wipe', 'zoom', 'circle']
export const TRANS_MIN = 0.2, TRANS_MAX = 2
/** Hai cảnh cạnh nhau có đặt được chuyển cảnh không (cảnh bản đồ có kiểu hạ cánh riêng). */
export const canJoin = (p: Project, i: number) => i > 0 && isVisual(p.scenes[i]) && isVisual(p.scenes[i - 1])

/** Chuyển cảnh thật sự chạy ở đầu cảnh i, đã thu ngắn để không dài quá nửa cảnh, tròn khung hình. */
export function transAt(p: Project, i: number): { kind: TransKind; duration: number } | null {
  const s = p.scenes[i]
  if (!canJoin(p, i) || !isVisual(s) || !s.trans) return null
  const d = Math.floor(Math.min(s.trans.duration, s.duration / 2, p.scenes[i - 1].duration / 2) * 30 + 1e-6) / 30
  return d >= 0.1 ? { kind: s.trans.kind, duration: d } : null
}

export interface Cross { from: Visual; to: Visual; kind: TransKind; k: number }
export function crossAt(p: Project, t: number): Cross | null {
  const s = sceneAt(p, t)
  if (!s) return null
  const i = p.scenes.indexOf(s), tr = transAt(p, i)
  if (!tr || t - s.start >= tr.duration) return null
  return { from: p.scenes[i - 1] as Visual, to: s as Visual, kind: tr.kind, k: Math.max(0, (t - s.start) / tr.duration) }
}

const smooth = (a: number, b: number, v: number) => { const x = Math.min(1, Math.max(0, (v - a) / (b - a))); return x * x * (3 - 2 * x) }
const pct = (v: number) => `${Math.round(v * 1e4) / 100}%`

/** CSS của cảnh cũ (nằm dưới) và cảnh mới (nằm trên) ở tiến độ k 0..1, theo đúng công thức xfade. */
export function crossStyle(kind: TransKind, k: number): { from: CSSProperties; to: CSSProperties; back: string } {
  const p = 1 - k, back = kind === 'white' ? '#fff' : '#000'
  switch (kind) {
    case 'black':
    case 'white': {
      const a = p * smooth(0.8, 1, p), b = k * (1 - smooth(0.2, 1, p))
      return { from: { opacity: b < 1 ? a / (1 - b) : 0 }, to: { opacity: b }, back }
    }
    case 'slide': return { from: { transform: `translateX(-${pct(k)})` }, to: { transform: `translateX(${pct(p)})` }, back }
    case 'up': return { from: { transform: `translateY(-${pct(k)})` }, to: { transform: `translateY(${pct(p)})` }, back }
    case 'wipe': return { from: {}, to: { clipPath: `inset(0 0 0 ${pct(p)})` }, back }
    case 'zoom': return { from: { transform: `scale(${Math.min(50, 1 / Math.max(0.02, smooth(0.5, 1, p)))})` }, to: { opacity: 1 - smooth(0, 0.5, p) }, back }
    case 'circle': {
      // cảnh mới hiện từ giữa ra; mép mờ đi theo smoothstep như xfade
      const q = (p - 0.5) * 3, stops = Array.from({ length: 9 }, (_, i) => `rgb(0 0 0 / ${(1 - smooth(0, 1, i / 8 + q)).toFixed(3)}) ${i * 12.5}%`)
      const mask = `radial-gradient(circle farthest-corner at center, ${stops.join(', ')})`
      return { from: {}, to: { maskImage: mask, WebkitMaskImage: mask }, back }
    }
    default: return { from: {}, to: { opacity: k }, back }
  }
}
