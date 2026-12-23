import { altitudeProfile, altitudeToZoom, cameraAt, zoomToAltitude } from './camera'
import type { MapScene } from '../api/types'

const scene = (easing: MapScene['easing'], b0 = 0, b1 = 0): MapScene => ({
  id: 's', kind: 'map', label: '', start: 0, duration: 4, easing,
  keys: [
    { t: 0, center: [107, 10.8], altitude: 4000, pitch: 0, bearing: b0 },
    { t: 4, center: [107.04, 10.84], altitude: 1000, pitch: 40, bearing: b1 },
  ],
})

it('độ cao và zoom là nghịch đảo nhau', () => {
  expect(zoomToAltitude(altitudeToZoom(1240, 10.78, 800, 42), 10.78, 800, 42)).toBeCloseTo(1240, 3)
})

it('thấp hơn thì zoom lớn hơn', () => {
  expect(altitudeToZoom(500, 10.78, 800, 0)).toBeGreaterThan(altitudeToZoom(5000, 10.78, 800, 0))
  expect(altitudeToZoom(500, 10.78, 800, 0) - altitudeToZoom(1000, 10.78, 800, 0)).toBeCloseTo(1, 5)
})

it('linear ở giữa: tâm/nghiêng trung bình, độ cao trung bình nhân', () => {
  const c = cameraAt(scene('linear'), 2)
  expect(c.center[0]).toBeCloseTo(107.02)
  expect(c.pitch).toBeCloseTo(20)
  expect(c.altitude).toBeCloseTo(2000) // sqrt(4000*1000)
})

it('easeInOut chậm hơn linear ở 25%', () => {
  expect(cameraAt(scene('easeInOut'), 1).pitch).toBeLessThan(cameraAt(scene('linear'), 1).pitch)
})

it('giữ nguyên ngoài khoảng key', () => {
  expect(cameraAt(scene('linear'), -1).altitude).toBe(4000)
  expect(cameraAt(scene('linear'), 9).altitude).toBe(1000)
})

it('hướng nhìn đi theo cung ngắn nhất', () => {
  const b = cameraAt(scene('linear', 350, 10), 2).bearing
  expect(Math.min(b, 360 - b)).toBeLessThan(1e-6) // ~0 độ, không đi vòng qua 180
})

it('đường độ cao có số mẫu đúng', () => {
  const p = altitudeProfile(scene('linear'), 9)
  expect(p).toHaveLength(9)
  expect(p[0]).toBe(4000)
  expect(p[8]).toBe(1000)
})
