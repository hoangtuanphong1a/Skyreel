import distance from '@turf/distance'
import type { Feature, LineString } from 'geojson'
import { get, set, stores } from './db'
import type { LngLat } from './types'

export class GeoError extends Error { name = 'GeoError' }

export interface PlaceResult { name: string; address: string; center: LngLat }
export type AmenityKind = 'school' | 'mall' | 'hospital' | 'park' | 'market'
export interface Amenity { name: string; kind: AmenityKind; center: LngLat; distanceM: number }
export interface RouteResult { line: Feature<LineString>; distanceM: number; minutes: number; estimated: boolean }

export const AMENITY_LABEL: Record<AmenityKind, string> = {
  school: 'Trường học', mall: 'Trung tâm mua sắm', hospital: 'Bệnh viện', park: 'Công viên', market: 'Chợ',
}

const mem = new Map<string, unknown>()
let lastNominatim = 0
let queue: Promise<unknown> = Promise.resolve()

/** Dùng trong test. */
export function __resetGeo() { mem.clear(); lastNominatim = 0; queue = Promise.resolve() }

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

async function cached<T>(key: string, load: () => Promise<T>): Promise<T> {
  if (mem.has(key)) return mem.get(key) as T
  try {
    const hit = await get<T>(key, stores.geocache)
    if (hit !== undefined) { mem.set(key, hit); return hit }
  } catch { /* cache hỏng thì bỏ qua */ }
  const v = await load()
  mem.set(key, v)
  set(key, v, stores.geocache).catch(() => {})
  return v
}

/** Nominatim: tối đa 1 lời gọi/giây, xếp hàng tuần tự. */
function throttled<T>(fn: () => Promise<T>): Promise<T> {
  const run = queue.then(async () => {
    const wait = lastNominatim + 1000 - Date.now()
    if (wait > 0) await sleep(wait)
    lastNominatim = Date.now()
    return fn()
  })
  queue = run.catch(() => {})
  return run
}

async function fetchTimeout(url: string, ms: number, init?: RequestInit): Promise<Response> {
  const ctl = new AbortController()
  const timer = setTimeout(() => ctl.abort(), ms)
  try { return await fetch(url, { ...init, signal: ctl.signal }) } finally { clearTimeout(timer) }
}

export async function searchPlaces(q: string): Promise<PlaceResult[]> {
  const query = q.trim().toLowerCase()
  if (query.length < 2) return []
  return cached(`search:${query}`, () =>
    throttled(async () => {
      let res: Response
      try {
        res = await fetchTimeout(
          `https://nominatim.openstreetmap.org/search?format=jsonv2&countrycodes=vn&accept-language=vi&limit=6&q=${encodeURIComponent(query)}`,
          8000,
        )
      } catch {
        throw new GeoError('Không kết nối được dịch vụ tìm địa chỉ, kiểm tra mạng rồi thử lại')
      }
      if (res.status === 429) throw new GeoError('Dịch vụ tìm địa chỉ đang bận, thử lại sau ít giây')
      if (!res.ok) throw new GeoError('Dịch vụ tìm địa chỉ đang lỗi, thử lại sau')
      const rows = (await res.json()) as { display_name: string; name?: string; lon: string; lat: string }[]
      return rows.map((r) => ({
        name: r.name || r.display_name.split(',')[0],
        address: r.display_name,
        center: [Number(r.lon), Number(r.lat)] as LngLat,
      }))
    }),
  )
}

const OVERPASS_TAGS: Record<AmenityKind, string[]> = {
  school: ['amenity=school', 'amenity=university', 'amenity=kindergarten'],
  mall: ['shop=mall', 'shop=supermarket'],
  hospital: ['amenity=hospital', 'amenity=clinic'],
  park: ['leisure=park'],
  market: ['amenity=marketplace'],
}

export async function findAmenities(center: LngLat, radiusM: number, kinds: AmenityKind[]): Promise<Amenity[]> {
  const key = `amen:${center.map((n) => n.toFixed(4)).join(',')}:${radiusM}:${[...kinds].sort().join(',')}`
  return cached(key, async () => {
    const parts = kinds.flatMap((k) =>
      OVERPASS_TAGS[k].map((tag) => {
        const [a, b] = tag.split('=')
        return `nwr["${a}"="${b}"](around:${radiusM},${center[1]},${center[0]});`
      }),
    )
    const body = `[out:json][timeout:20];(${parts.join('')});out center 60;`
    let res: Response
    try {
      res = await fetchTimeout('https://overpass-api.de/api/interpreter', 20000, { method: 'POST', body: 'data=' + encodeURIComponent(body), headers: { 'Content-Type': 'application/x-www-form-urlencoded' } })
    } catch {
      throw new GeoError('Không tải được tiện ích quanh dự án, kiểm tra mạng rồi thử lại')
    }
    if (!res.ok) throw new GeoError('Dịch vụ tiện ích đang bận, thử lại sau')
    const json = (await res.json()) as { elements: { tags?: Record<string, string>; lat?: number; lon?: number; center?: { lat: number; lon: number } }[] }
    const out: Amenity[] = []
    for (const el of json.elements) {
      const lat = el.lat ?? el.center?.lat
      const lon = el.lon ?? el.center?.lon
      const name = el.tags?.name
      if (lat == null || lon == null || !name) continue
      const kind = kinds.find((k) => OVERPASS_TAGS[k].some((t) => { const [a, b] = t.split('='); return el.tags?.[a] === b }))
      if (!kind) continue
      out.push({ name, kind, center: [lon, lat], distanceM: Math.round(distance(center, [lon, lat]) * 1000) })
    }
    return out.sort((a, b) => a.distanceM - b.distanceM).slice(0, 30)
  })
}

function straightLine(from: LngLat, to: LngLat, mode: 'drive' | 'walk'): RouteResult {
  const km = distance(from, to)
  const speed = mode === 'drive' ? 40 : 4.5
  return {
    line: { type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: [from, to] } },
    distanceM: Math.round(km * 1000),
    minutes: Math.max(1, Math.round((km / speed) * 60)),
    estimated: true,
  }
}

export async function routeTo(from: LngLat, to: LngLat, mode: 'drive' | 'walk'): Promise<RouteResult> {
  const profile = mode === 'drive' ? 'driving' : 'foot'
  const url = `https://router.project-osrm.org/route/v1/${profile}/${from.join(',')};${to.join(',')}?overview=full&geometries=geojson`
  try {
    const res = await fetchTimeout(url, 8000)
    if (!res.ok) return straightLine(from, to, mode)
    const json = (await res.json()) as { code: string; routes?: { distance: number; duration: number; geometry: LineString }[] }
    const r = json.routes?.[0]
    if (json.code !== 'Ok' || !r) return straightLine(from, to, mode)
    return { line: { type: 'Feature', properties: {}, geometry: r.geometry }, distanceM: Math.round(r.distance), minutes: Math.max(1, Math.round(r.duration / 60)), estimated: false }
  } catch {
    return straightLine(from, to, mode)
  }
}
