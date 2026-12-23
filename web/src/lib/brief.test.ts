import { parseBrief } from './brief'

it('tách số liệu và nhãn', () => {
  const b = parseBrief('Căn hộ ở Long Thành: 5 phút ra cao tốc, 12 phút tới sân bay, 1.200 căn, từ 2,8 tỷ')
  expect(b.stats).toEqual([
    { value: '5 PHÚT', label: 'ra cao tốc', kind: 'stat' },
    { value: '12 PHÚT', label: 'tới sân bay', kind: 'stat' },
    { value: '1.200 CĂN', label: '', kind: 'stat' },
    { value: 'Từ 2,8 tỷ', label: 'giá tham khảo', kind: 'price' },
  ])
  expect(b.templateId).toBe('duong-toi')
  expect(b.place).toBe('Long Thành')
})

it('gợi ý kiểu theo từ khoá', () => {
  expect(parseBrief('Lô đất nền 120 m2 sổ đỏ').templateId).toBe('dat-nen')
  expect(parseBrief('Cập nhật tiến độ xây dựng tháng 12').templateId).toBe('tien-do')
  expect(parseBrief('Gần trường học, chợ').templateId).toBe('tien-ich')
  expect(parseBrief('').templateId).toBeNull()
})

it('tối đa 4 số liệu', () => {
  expect(parseBrief('1 km, 2 km, 3 km, 4 km, 5 km').stats).toHaveLength(4)
})

import { applyBrief } from './brief'
import { buildDemoProject } from '../api/seed'

it('đổ số liệu vào timeline', () => {
  const p = buildDemoProject()
  const q = applyBrief(p, parseBrief('5 phút ra cao tốc, 1.200 căn, từ 2,8 tỷ'))
  const stats = q.texts.filter((t) => t.kind === 'stat')
  expect(stats.map((s) => s.text)).toEqual(['5 PHÚT', '1.200 CĂN'])
  stats.forEach((s) => expect(s.start + s.duration).toBeLessThanOrEqual(p.landing!.t + 0.01))
  const price = q.texts.find((t) => t.kind === 'price')!
  expect(price.text).toBe('Từ 2,8 tỷ')
  expect(price.start).toBeGreaterThanOrEqual(p.landing!.t)
  expect(q.texts.some((t) => t.kind === 'title')).toBe(true)
})

it('không có số liệu thì giữ nguyên', () => {
  const p = buildDemoProject()
  expect(applyBrief(p, parseBrief('căn hộ đẹp'))).toBe(p)
})

it('review sản phẩm: đọc pin, màn hình, giá; tên sản phẩm trước dấu hai chấm', () => {
  const b = parseBrief('Tai nghe Sora X2: pin 30 giờ, chống ồn 40%, giá 1,9 triệu', 'review')
  expect(b.subject).toBe('Tai nghe Sora X2')
  expect(b.templateId).toBe('review-san-pham')
  expect(b.stats.map((s) => s.value)).toEqual(['30 GIỜ', '40%', '1,9 triệu'])
  expect(b.stats[2].kind).toBe('price')
})

it('review địa điểm: giá k và vị trí', () => {
  const b = parseBrief('Quán cà phê Mây ở Đà Lạt: mở cửa 7 giờ, từ 45k mỗi người', 'place')
  expect(b.templateId).toBe('review-dia-diem')
  expect(b.place).toBe('Đà Lạt')
  expect(b.stats.map((s) => s.value)).toEqual(['7 GIỜ', 'Từ 45k'])
})

it('km không bị đọc thành k', () => {
  expect(parseBrief('3 km tới cầu').stats[0].value).toBe('3 KM')
})
