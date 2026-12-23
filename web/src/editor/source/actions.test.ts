import { buildDemoProject } from '../../api/seed'
import { chapters, projectDuration } from '../timeline'
import { addCard, addPin, addPlot, addRoute, dropPhoto, layerWindow, setAudio } from './actions'
import { parsePlotFile, PlotFileError } from './importPlot'

const square = { type: 'Feature' as const, properties: {}, geometry: { type: 'Polygon' as const, coordinates: [[[107, 10.7], [107.01, 10.7], [107.01, 10.71], [107, 10.7]]] } }

it('lớp mới hiện từ playhead, tối đa 4 giây, không quá cuối video', () => {
  const p = buildDemoProject()
  expect(layerWindow(p, 2)).toEqual({ start: 2, duration: 4 })
  expect(layerWindow(p, 13)).toEqual({ start: 13, duration: 2 })
  expect(layerWindow(p, 99)).toEqual({ start: 14, duration: 1 })
})

it('ghim, tuyến (giữ phút và cờ ước tính), khu đất phủ chương Trên cao', () => {
  const p0 = buildDemoProject()
  const a = addPin(p0, 'Sân bay', [107.1, 10.8], 3)
  expect(a.project.overlays.at(-1)).toMatchObject({ kind: 'pin', name: 'Sân bay', start: 3 })
  const r = addRoute(a.project, 'Đường tới sân bay', { line: { type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: [[107, 10], [107.1, 10.1]] } }, distanceM: 9000, minutes: 12, estimated: true }, 5)
  expect(r.project.overlays.at(-1)).toMatchObject({ kind: 'route', minutes: 12, estimated: true })
  const k = addPlot(r.project, 'Khu đất', square)
  const sky = chapters(p0).sky!
  expect(k.project.overlays.at(-1)).toMatchObject({ kind: 'plot', start: sky[0], duration: sky[1] - sky[0] })
})

it('thả ảnh vào cảnh ảnh trống thì điền, không đổi độ dài video', () => {
  const p = buildDemoProject()
  const empty = p.scenes.find((s) => s.kind === 'photo' && !s.assetId)!
  const { project, id } = dropPhoto(p, 'a_1', 'Phối cảnh', empty.start + 0.1)
  expect(id).toBe(empty.id)
  expect(project.scenes.find((s) => s.id === empty.id)).toMatchObject({ assetId: 'a_1' })
  expect(projectDuration(project)).toBeCloseTo(projectDuration(p))
})

it('thả ảnh vào cảnh bản đồ thì chèn cảnh ảnh mới ngay sau', () => {
  const p = buildDemoProject()
  const { project, id } = dropPhoto(p, 'a_2', 'Mặt bằng', 1)
  const i = project.scenes.findIndex((s) => s.id === id)
  expect(i).toBe(1)
  expect(project.scenes[i]).toMatchObject({ kind: 'photo', assetId: 'a_2', duration: 2.5 })
  expect(projectDuration(project)).toBeCloseTo(projectDuration(p) + 2.5)
})

it('gán nhạc thay cái cũ, thêm giọng đọc mới phủ cả video', () => {
  const p = buildDemoProject()
  const m = setAudio(p, 'music', 'nhac-sang-2', 'Nhạc sáng, nhịp vừa')
  expect(m.audio.filter((a) => a.track === 'music')).toHaveLength(1)
  expect(m.audio.find((a) => a.track === 'music')).toMatchObject({ source: 'nhac-sang-2' })
  const v = setAudio(m, 'voice', 'giong-nu-bac', 'Giọng nữ, miền Bắc')
  expect(v.audio.find((a) => a.track === 'voice')).toMatchObject({ start: 0, duration: projectDuration(p) })
})

it('thẻ kiểu ghim gắn vào vị trí dự án', () => {
  const p = buildDemoProject()
  expect(addCard(p, 'pin', 'X', 2).project.texts.at(-1)!.anchor).toEqual({ type: 'geo', at: p.center })
  expect(addCard(p, 'tilt', 'X', 2).project.texts.at(-1)!.anchor.type).toBe('screen')
})

it('đọc khu đất từ GeoJSON và KML, tự khép vòng', () => {
  const g = parsePlotFile('lo.geojson', JSON.stringify({ type: 'FeatureCollection', features: [{ type: 'Feature', geometry: { type: 'Polygon', coordinates: [[[1, 2], [3, 2], [3, 4]]] } }] }))
  expect(g.geometry.coordinates[0]).toEqual([[1, 2], [3, 2], [3, 4], [1, 2]])
  const kml = `<?xml version="1.0"?><kml xmlns="http://www.opengis.net/kml/2.2"><Placemark><Polygon><outerBoundaryIs><LinearRing><coordinates>107,10.7,0 107.01,10.7,0 107.01,10.71,0 107,10.7,0</coordinates></LinearRing></outerBoundaryIs></Polygon></Placemark></kml>`
  expect(parsePlotFile('lo.kml', kml).geometry.coordinates[0]).toHaveLength(4)
  expect(() => parsePlotFile('lo.pdf', '')).toThrow(PlotFileError)
  expect(() => parsePlotFile('lo.geojson', '{"type":"Point","coordinates":[1,2]}')).toThrow('Không thấy vùng')
})
