import { parseBrief } from '../lib/brief'
import { en, vi } from './dict'
import { formatNum, translate, translateContent } from './index'

it('en có đủ mọi key của vi và không để trống', () => {
  for (const k of Object.keys(vi) as (keyof typeof vi)[]) expect(en[k], k).toBeTruthy()
})

it('điền biến vào chuỗi', () => {
  expect(translate('vi', 'common.plan', { name: 'Pro' })).toBe('Gói Pro')
  expect(translate('en', 'nav.projectCount', { n: 2, max: 3 })).toBe('2/3 projects')
})

it('dịch nội dung từ dữ liệu, giữ nguyên chuỗi lạ', () => {
  expect(translateContent('en', 'Miễn phí')).toBe('Free')
  expect(translateContent('en', 'Gói Miễn phí tạo tối đa 3 dự án')).toBe('The Free plan allows up to 3 projects')
  expect(translateContent('en', 'Aurora Residence')).toBe('Aurora Residence')
  expect(translateContent('vi', 'Miễn phí')).toBe('Miễn phí')
})

it('định dạng số theo ngôn ngữ', () => {
  expect(formatNum('vi', 1200)).toBe('1.200')
  expect(formatNum('en', 1200)).toBe('1,200')
  expect(formatNum('en', 15, 1)).toBe('15.0')
})

it('đọc câu mô tả tiếng Anh', () => {
  const b = parseBrief('Apartments in Long Thanh, Dong Nai: 5 min to the highway, 1,200 units, from 2.8 billion', 'bds', 'en')
  expect(b.stats.map((s) => s.value)).toEqual(['5 MIN', '1,200 UNITS', 'From 2.8 billion'])
  expect(b.place).toBe('Long Thanh')
  expect(b.templateId).toBe('duong-toi')
  const r = parseBrief('Sora X2 earbuds: 30 hours battery, 40% noise cancelling, price 1.9 million', 'review', 'en')
  expect(r.stats.map((s) => s.value)).toEqual(['30 HRS', '40%', '1.9 million'])
  expect(r.subject).toBe('Sora X2 earbuds')
})
