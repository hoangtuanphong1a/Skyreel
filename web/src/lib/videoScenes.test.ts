import { sceneAt, sceneTimeline } from './videoScenes'

const full = {
  place: { stills: { levels: [{}, {}], dur: 6 } },
  hero: { img: 'a' },
  plan: { img: 'b' },
  rooms: [{}, {}, {}, {}],
  price: { value: '4,3' },
}

it('tính đầu/cuối cảnh như compose (chồng 0.25 s)', () => {
  expect(sceneTimeline(full)).toEqual([
    { id: 'sat', start: 0, end: 6.3 },
    { id: 'hero', start: 6.05, end: 10.65 },
    { id: 'plan', start: 10.4, end: 14.2 },
    { id: 'rooms', start: 13.95, end: 20.55 },
    { id: 'price', start: 20.3, end: 24.3 },
  ])
})

it('bỏ cảnh thiếu dữ liệu; phòng cần ảnh layout', () => {
  expect(sceneTimeline({ hero: { img: 'a' }, rooms: [{}] }).map((s) => s.id)).toEqual(['hero'])
  expect(sceneTimeline(null)).toEqual([])
})

it('sceneAt trả cảnh sau ở vùng chồng', () => {
  const t = sceneTimeline(full)
  expect(sceneAt(t, 0)).toBe('sat')
  expect(sceneAt(t, 6.1)).toBe('hero')
  expect(sceneAt(t, 23)).toBe('price')
})
