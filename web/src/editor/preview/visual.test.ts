import type { Look, PhotoScene, Project, Scene, VideoScene } from '../../api/types'
import { duckGain, voiceSpans } from './audioPlayer'
import { boxOf, canJoin, crossAt, crossStyle, isPlain, lookMatrix, LOOKS, PLAIN, sourceAt, svgMatrix, TRANS, transAt } from './visual'

const clip = (id: string, p: Partial<VideoScene> = {}): VideoScene => ({ id, kind: 'video', mediaId: 'm1', start: 0, duration: 4, in: 0, srcDur: 10, speed: 1, volume: 1, fit: 'contain', label: id, ...p })
const photo = (p: Partial<PhotoScene> = {}): PhotoScene => ({ id: 'anh', kind: 'photo', assetId: 'a1', start: 4, duration: 1, motion: 'pan', speed: 2, label: 'Ảnh', ...p })
const project = (scenes: Scene[], p: Partial<Project> = {}): Project => ({
  id: 'p', schemaVersion: 1, name: 'P', address: '', center: [106.7, 10.77], aspect: '9:16', scenes, overlays: [], texts: [], audio: [], landing: null, status: 'draft', createdAt: 0, updatedAt: 0, ...p,
})
const paint = (l: Partial<Look>, rgb: number[]) => { const m = lookMatrix({ ...PLAIN, ...l }); return [0, 1, 2].map((r) => m[r * 4] * rgb[0] + m[r * 4 + 1] * rgb[1] + m[r * 4 + 2] * rgb[2] + m[r * 4 + 3]) }

it('màu gốc không đổi gì; độ đậm 0 cũng vậy', () => {
  expect(lookMatrix(PLAIN)).toEqual([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0])
  expect(lookMatrix({ ...PLAIN, preset: 'mono', strength: 0 })).toEqual(lookMatrix(PLAIN))
  expect([isPlain(undefined), isPlain(PLAIN), isPlain({ ...PLAIN, preset: 'warm' }), isPlain({ ...PLAIN, bright: 0.1 })]).toEqual([true, true, false, false])
})

it('trắng đen cho ba kênh bằng nhau, ấm thì đỏ hơn xanh, sáng thì sáng hơn', () => {
  const [r, g, b] = paint({ preset: 'mono' }, [0.8, 0.3, 0.1])
  expect(g).toBeCloseTo(r, 4); expect(b).toBeCloseTo(r, 4)
  const warm = paint({ warm: 1 }, [0.5, 0.5, 0.5])
  expect(warm[0]).toBeGreaterThan(warm[2])
  expect(paint({ bright: 0.5 }, [0.5, 0.5, 0.5])[0]).toBeCloseTo(0.65, 3)
})

it('mọi bộ lọc nằm trong giới hạn máy chủ nhận và ra đủ 20 số cho feColorMatrix', () => {
  for (const preset of LOOKS) for (const v of [-1, 1]) {
    const m = lookMatrix({ preset, strength: 1, bright: v, contrast: v, sat: v, warm: v })
    expect(m).toHaveLength(12)
    expect(Math.max(...m.map(Math.abs))).toBeLessThanOrEqual(2)
    expect(svgMatrix(m).split(' ')).toHaveLength(20)
  }
})

it('cỡ hình: vừa khung thì có viền, lấp khung thì tràn, phóng nhân thêm', () => {
  const wide = (p: Partial<VideoScene>) => boxOf(clip('a', p), 1920, 1080, 9 / 16)
  expect(wide({}).w).toBeCloseTo(1); expect(wide({}).h).toBeCloseTo(81 / 256)
  expect(wide({ fit: 'cover' }).h).toBeCloseTo(1); expect(wide({ fit: 'cover' }).w).toBeCloseTo(256 / 81)
  expect(wide({ place: { zoom: 2, x: 0.1, y: 0, rotate: 90, flipH: true } })).toMatchObject({ w: 2, x: 0.1, rotate: 90, flipH: true, flipV: false })
})

it('phát ngược đọc video gốc từ cuối về đầu đoạn', () => {
  const s = clip('a', { in: 2, duration: 3, speed: 2, reverse: true })
  expect([sourceAt(s, 0), sourceAt(s, 1), sourceAt(s, 3)]).toEqual([8, 6, 2])
  expect(sourceAt({ ...s, reverse: false }, 1)).toBe(4)
})

it('chuyển cảnh không dài quá nửa cảnh ngắn hơn, và không đặt cạnh cảnh bản đồ', () => {
  const map: Scene = { id: 'b', kind: 'map', start: 5, duration: 3, keys: [], easing: 'linear', label: 'Bay' }
  const p = project([clip('a'), photo({ trans: { kind: 'slide', duration: 2 } }), map, clip('c', { start: 8, trans: { kind: 'fade', duration: 1 } })])
  expect(transAt(p, 1)).toEqual({ kind: 'slide', duration: 0.5 })
  expect([canJoin(p, 0), canJoin(p, 1), canJoin(p, 2), canJoin(p, 3), transAt(p, 3)]).toEqual([false, true, false, false, null])
  expect(crossAt(p, 4.25)).toMatchObject({ from: { id: 'a' }, to: { id: 'anh' }, kind: 'slide', k: 0.5 })
  expect([crossAt(p, 3.9), crossAt(p, 4.6)]).toEqual([null, null])
})

it('mọi kiểu chuyển cảnh kết thúc ở cảnh mới rõ hoàn toàn', () => {
  for (const k of TRANS) {
    const { to } = crossStyle(k, 1)
    expect(to.opacity ?? 1).toBe(1)
    if (to.transform) expect(to.transform).toMatch(/\(0%\)/)
    if (to.clipPath) expect(to.clipPath).toBe('inset(0 0 0 0%)')
  }
})

it('nhạc hạ còn 30% trong lúc có giọng đọc, vào ra êm 0,3 giây', () => {
  const p = project([clip('a')], { duck: true, audio: [{ id: 'v', track: 'voice', source: 'm2', mediaId: 'm2', label: 'v', start: 1, duration: 2, volume: 1, fadeIn: 0, fadeOut: 0 }] })
  const spans = voiceSpans(p, false)
  expect(spans).toEqual([[1, 3]])
  expect([0, 1.5, 2.9, 4].map((t) => +duckGain(spans, t).toFixed(2))).toEqual([1, 0.3, 0.3, 1])
  expect([voiceSpans(p, true), voiceSpans({ ...p, duck: false }, false)]).toEqual([[], []])
})
