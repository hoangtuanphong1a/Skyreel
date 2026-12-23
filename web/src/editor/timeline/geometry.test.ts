import { rulerStep, snap, timeToX, xToTime } from './geometry'

it('đổi qua lại thời gian và toạ độ', () => {
  expect(xToTime(timeToX(6.2, 80), 80)).toBeCloseTo(6.2)
})
it('hít vào mốc gần', () => {
  expect(snap(7.97, [8], 8, 80)).toBe(8)
  expect(snap(7.5, [8], 8, 80)).toBe(7.5)
  expect(snap(4.02, [4, 4.05], 8, 80)).toBe(4)
})
it('vạch thước không quá dày', () => {
  expect(rulerStep(80) * 80).toBeGreaterThanOrEqual(64)
  expect(rulerStep(400)).toBe(0.5)
})
