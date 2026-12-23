import { PLANS, checkDuration, effectivePlan, exportLabelOf, perMonthVnd } from './plans'
import { fakeUser } from '../test/fakeUser'

it('giá và giới hạn khớp seed server', () => {
  expect(PLANS.day.priceVnd).toBe(29000)
  expect(PLANS.week.priceVnd).toBe(99000)
  expect(PLANS.month.priceVnd).toBe(249000)
  expect(PLANS.year.priceVnd).toBe(1990000)
  expect(PLANS.year.compareVnd).toBe(12 * PLANS.month.priceVnd)
  expect(PLANS.year.maxProjects).toBeNull()
})

it('gói năm rẻ hơn mỗi tháng so với gói tháng', () => {
  expect(perMonthVnd(PLANS.year)).toBeLessThan(PLANS.month.priceVnd)
})

it('checkDuration', () => {
  expect(checkDuration(PLANS.day, 30)).toBe(true)
  expect(checkDuration(PLANS.day, 31)).toBe(false)
  expect(checkDuration(PLANS.month, 90)).toBe(true)
})

it('exportLabelOf lấy độ phân giải cao nhất', () => {
  expect(exportLabelOf(['720p'])).toBe('720p')
  expect(exportLabelOf(['720p', '1080p', '4K'])).toBe('4K')
})

it('effectivePlan: hết hạn hoặc chưa cấp là free, admin dùng gói năm', () => {
  expect(effectivePlan(null).id).toBe('free')
  expect(effectivePlan(fakeUser('week')).id).toBe('week')
  expect(effectivePlan(fakeUser(null)).id).toBe('free')
  expect(effectivePlan(fakeUser('week', { planExpiresAt: '2020-01-01T00:00:00Z' })).id).toBe('free')
  expect(effectivePlan(fakeUser(null, { role: 'SUPERADMIN' })).id).toBe('year')
})
