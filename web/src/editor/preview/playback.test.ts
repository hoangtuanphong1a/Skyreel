import { buildDemoProject } from '../../api/seed'
import { frameAt, photoTransform } from './playback'

it('cảnh đúng theo thời điểm', () => {
  const p = buildDemoProject()
  expect(frameAt(p, 6.2).scene?.kind).toBe('map')
  expect(frameAt(p, 9).scene?.kind).toBe('photo')
})
it('tiến độ hạ cánh quanh điểm hạ cánh', () => {
  const p = buildDemoProject()
  const lp = frameAt(p, 8.1).landingProgress
  expect(lp).not.toBeNull()
  expect(lp!).toBeGreaterThan(0)
  expect(lp!).toBeLessThan(1)
  expect(frameAt(p, 5).landingProgress).toBeNull()
})
it('thẻ hiện đúng lúc', () => {
  const p = buildDemoProject()
  expect(frameAt(p, 6.2).visibleTexts.map((t) => t.text)).toContain('1.200 CĂN')
  expect(frameAt(p, 9).visibleTexts.map((t) => t.text)).not.toContain('1.200 CĂN')
})
it('không có landing thì không có chuyển cảnh', () => {
  const p = { ...buildDemoProject(), landing: null }
  for (const t of [7.8, 8, 8.2]) expect(frameAt(p, t).landingProgress).toBeNull()
})
it('kiểu cắt thẳng không có cửa sổ chuyển', () => {
  const p = buildDemoProject()
  p.landing = { ...p.landing!, style: 'cut' }
  expect(frameAt(p, 8).landingProgress).toBeNull()
})
it('transform ảnh', () => {
  expect(photoTransform('pushIn', 0)).toBe('scale(1)')
  expect(photoTransform('pullOut', 1)).toBe('scale(1)')
})
