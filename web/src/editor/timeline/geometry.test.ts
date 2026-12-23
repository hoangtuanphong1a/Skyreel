import { packRows, rulerStep, snap, snapRange, timeToX, xToTime } from './geometry'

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

it('hít mép cuối khi mép cuối gần mốc hơn', () => {
  expect(snapRange(2.03, 2, [4], 8, 80)).toBeCloseTo(2)
  expect(snapRange(3.98, 2, [4], 8, 80)).toBe(4)
  expect(snapRange(3, 2, [8], 8, 80)).toBe(3)
})
it('xếp đoạn chồng nhau vào hàng con', () => {
  const r = packRows([{ id: 'a', start: 0, duration: 3 }, { id: 'b', start: 2, duration: 2 }, { id: 'c', start: 3, duration: 1 }])
  expect(r.rows).toBe(2)
  expect(r.row).toEqual({ a: 0, b: 1, c: 0 })
})
