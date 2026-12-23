import type { Feature, Polygon, Position } from 'geojson'

export class PlotFileError extends Error { name = 'PlotFileError' }

const poly = (ring: Position[]): Feature<Polygon> => {
  const r = ring.map((c) => [Number(c[0]), Number(c[1])])
  if (r.length < 3 || r.some((c) => !Number.isFinite(c[0]) || !Number.isFinite(c[1]))) throw new PlotFileError('Khu đất cần ít nhất 3 điểm hợp lệ')
  const [a, z] = [r[0], r[r.length - 1]]
  if (a[0] !== z[0] || a[1] !== z[1]) r.push([a[0], a[1]])
  return { type: 'Feature', properties: {}, geometry: { type: 'Polygon', coordinates: [r] } }
}

function fromGeoJSON(text: string): Feature<Polygon> {
  let j: unknown
  try { j = JSON.parse(text) } catch { throw new PlotFileError('File GeoJSON không đọc được') }
  const geoms: { type: string; coordinates: unknown }[] = []
  const walk = (o: unknown) => {
    if (!o || typeof o !== 'object') return
    const g = o as { type?: string; features?: unknown[]; geometry?: unknown; geometries?: unknown[]; coordinates?: unknown }
    if (g.type === 'FeatureCollection') g.features?.forEach(walk)
    else if (g.type === 'Feature') walk(g.geometry)
    else if (g.type === 'GeometryCollection') g.geometries?.forEach(walk)
    else if (g.type === 'Polygon' || g.type === 'MultiPolygon') geoms.push(g as { type: string; coordinates: unknown })
  }
  walk(j)
  const g = geoms[0]
  if (!g) throw new PlotFileError('Không thấy vùng (Polygon) nào trong file')
  const ring = g.type === 'Polygon' ? (g.coordinates as Position[][])[0] : (g.coordinates as Position[][][])[0][0]
  return poly(ring)
}

function fromKML(text: string): Feature<Polygon> {
  const doc = new DOMParser().parseFromString(text, 'application/xml')
  if (doc.getElementsByTagName('parsererror').length) throw new PlotFileError('File KML không đọc được')
  const p = doc.getElementsByTagName('Polygon')[0]
  const coords = p?.getElementsByTagName('outerBoundaryIs')[0]?.getElementsByTagName('coordinates')[0] ?? p?.getElementsByTagName('coordinates')[0]
  if (!coords?.textContent) throw new PlotFileError('Không thấy vùng (Polygon) nào trong file')
  const ring = coords.textContent.trim().split(/\s+/).map((s) => s.split(',').map(Number))
  return poly(ring)
}

/** Đọc khu đất từ file .kml hoặc .geojson/.json (lấy vùng đầu tiên). */
export function parsePlotFile(name: string, text: string): Feature<Polygon> {
  const ext = name.toLowerCase().split('.').pop()
  if (ext === 'kml') return fromKML(text)
  if (ext === 'geojson' || ext === 'json') return fromGeoJSON(text)
  throw new PlotFileError('Chỉ nhận file .kml hoặc .geojson')
}
