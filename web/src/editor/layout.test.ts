import { modeFor, resolveLayout, type Saved } from './layout'

const none: Saved = { left: null, right: null, timeline: null, leftOpen: true, rightOpen: true }

it('chế độ theo bề rộng (spec mục 10)', () => {
  expect(modeFor(1920)).toBe('full')
  expect(modeFor(1440)).toBe('full')
  expect(modeFor(1439)).toBe('narrow')
  expect(modeFor(1280)).toBe('narrow')
  expect(modeFor(1279)).toBe('drawer')
  expect(modeFor(1024)).toBe('drawer')
  expect(modeFor(1023)).toBe('small')
})

it('màn thấp 1536x695: timeline ~40% chiều cao', () => {
  expect(resolveLayout(1536, 695, none).timeline).toBe(278)
  expect(resolveLayout(1920, 1080, none).timeline).toBe(352)
})

it('kích thước đã kéo bị kẹp trong giới hạn từng chế độ', () => {
  const s: Saved = { ...none, left: 999, right: 10, timeline: 5000 }
  const full = resolveLayout(1920, 1080, s)
  expect(full.left).toBe(420)
  expect(full.right).toBe(240)
  expect(full.timeline).toBe(648)
  expect(resolveLayout(1300, 800, s).left).toBe(320)
})

it('chế độ ngăn kéo không chiếm cột trái/phải', () => {
  const r = resolveLayout(1100, 800, none)
  expect(r.leftOpen).toBe(false)
  expect(r.rightOpen).toBe(false)
  expect(resolveLayout(1500, 800, { ...none, leftOpen: false }).leftOpen).toBe(false)
})
