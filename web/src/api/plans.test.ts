import { PLANS, checkDuration } from './plans'

it('giá và giới hạn theo spec', () => {
  expect(PLANS.free.priceVnd).toBe(0)
  expect(PLANS.basic.priceVnd).toBe(299000)
  expect(PLANS.pro.priceVnd).toBe(699000)
  expect(PLANS.agency.priceVnd).toBe(1990000)
  expect(PLANS.agency.maxProjects).toBeNull()
})

it('checkDuration', () => {
  expect(checkDuration(PLANS.free, 15)).toBe(true)
  expect(checkDuration(PLANS.free, 16)).toBe(false)
  expect(checkDuration(PLANS.pro, 120)).toBe(true)
})
