import distance from '@turf/distance'
import { __resetGeo, GeoError, routeTo, searchPlaces } from './geo'
import { resetAll } from './db'

const okSearch = (name: string) => new Response(JSON.stringify([{ display_name: `${name}, Đồng Nai, Việt Nam`, name, lon: '107.02', lat: '10.78' }]), { status: 200 })

beforeEach(async () => { await resetAll(); __resetGeo() })
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals() })

it('giới hạn 1 lời gọi Nominatim mỗi giây', async () => {
  const calls: number[] = []
  vi.stubGlobal('fetch', vi.fn(async () => { calls.push(Date.now()); return okSearch('x') }))
  vi.useFakeTimers({ toFake: ['setTimeout', 'Date'] })
  let done = false
  const all = Promise.all([searchPlaces('a1'), searchPlaces('a2'), searchPlaces('a3')]).then(() => { done = true })
  for (let i = 0; i < 40 && !done; i++) await vi.advanceTimersByTimeAsync(250)
  await all
  expect(calls).toHaveLength(3)
  expect(calls[1] - calls[0]).toBeGreaterThanOrEqual(1000)
  expect(calls[2] - calls[1]).toBeGreaterThanOrEqual(1000)
})

it('cache truy vấn trùng', async () => {
  const f = vi.fn(async () => okSearch('Long Thành'))
  vi.stubGlobal('fetch', f)
  const r1 = await searchPlaces('Long Thành')
  const r2 = await searchPlaces('  long thành ')
  expect(f).toHaveBeenCalledTimes(1)
  expect(r1[0].center).toEqual([107.02, 10.78])
  expect(r2).toEqual(r1)
})

it('429 → GeoError tiếng Việt', async () => {
  vi.stubGlobal('fetch', vi.fn(async () => new Response('', { status: 429 })))
  const err = await searchPlaces('abc').catch((e) => e)
  expect(err).toBeInstanceOf(GeoError)
  expect(err.message).toBe('Dịch vụ tìm địa chỉ đang bận, thử lại sau ít giây')
})

it('mất mạng → GeoError', async () => {
  vi.stubGlobal('fetch', vi.fn(async () => { throw new TypeError('Failed to fetch') }))
  const err = await searchPlaces('xyz').catch((e) => e)
  expect(err).toBeInstanceOf(GeoError)
})

it('OSRM lỗi → đường thẳng ước tính', async () => {
  vi.stubGlobal('fetch', vi.fn(async () => { throw new TypeError('offline') }))
  const from: [number, number] = [107.02, 10.785]
  const to: [number, number] = [106.95, 10.82]
  const r = await routeTo(from, to, 'drive')
  const km = distance(from, to)
  expect(r.estimated).toBe(true)
  expect(r.distanceM).toBeCloseTo(km * 1000, -1)
  expect(r.minutes).toBe(Math.max(1, Math.round((km / 40) * 60)))
  const walk = await routeTo(from, to, 'walk')
  expect(walk.minutes).toBe(Math.max(1, Math.round((km / 4.5) * 60)))
})

it('OSRM ok → tuyến thật', async () => {
  vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({
    code: 'Ok', routes: [{ distance: 12000, duration: 900, geometry: { type: 'LineString', coordinates: [[107.02, 10.785], [107.0, 10.8], [106.95, 10.82]] } }],
  }), { status: 200 })))
  const r = await routeTo([107.02, 10.785], [106.95, 10.82], 'drive')
  expect(r.estimated).toBe(false)
  expect(r.minutes).toBe(15)
  expect(r.distanceM).toBe(12000)
  expect(r.line.geometry.coordinates).toHaveLength(3)
})
