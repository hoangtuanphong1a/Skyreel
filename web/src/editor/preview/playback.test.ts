import { buildDemoProject } from '../../api/seed'
import { cameraNow, cardMotion, frameAt, landingVisual, photoTransform } from './playback'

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

it('hiệu ứng hạ cánh', () => {
  expect(landingVisual('clouds', 0.5).veil).toBeCloseTo(1)
  expect(landingVisual('clouds', null).veil).toBe(0)
  expect(landingVisual('cut', 0.5).transform).toBe('none')
  expect(landingVisual('flip', 0.25).transform).toContain('rotateY(45deg)')
  expect(landingVisual('flip', 0.75).transform).toContain('rotateY(-45deg)')
})
it('thẻ hiện dần rồi mờ đi khi hết', () => {
  const it0 = { start: 2, duration: 3 }
  expect(cardMotion('fade', 2, it0).opacity).toBe(0)
  expect(cardMotion('fade', 3, it0).opacity).toBe(1)
  expect(cardMotion('pop', 4.9, it0).opacity).toBeCloseTo(0.4)
})
it('camera hiện tại: ưu tiên camera kéo tay, cảnh ảnh thì null', () => {
  const p = buildDemoProject()
  const live = { t: 0, center: [1, 2] as [number, number], altitude: 500, pitch: 30, bearing: 10 }
  expect(cameraNow(p, 6, null)?.cam.altitude).toBeGreaterThan(0)
  expect(cameraNow(p, 6, live)?.cam).toMatchObject({ center: [1, 2], altitude: 500 })
  expect(cameraNow(p, 9, null)).toBeNull()
})
