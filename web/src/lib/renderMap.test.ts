import * as engine from '../../../engine/trinh-duyet/render.js'
import { renderMap } from './renderMap'

vi.mock('../../../engine/trinh-duyet/render.js', () => ({ check: vi.fn(), render: vi.fn() }))

let made = 0
const revoked: string[] = []
const spec = { end: 46, audio: 'tieng.wav', map: { data: 'du-lieu.js', sat: 've-tinh.jpg' }, photos: [{ img: 'input/01.jpg', from: 1, to: 2 }] }
const urls: string[] = []

beforeEach(() => {
  made = 0; revoked.length = 0; urls.length = 0
  vi.stubGlobal('fetch', vi.fn(async (u: string) => {
    urls.push(String(u).replace(/^.*\/video-jobs/, ''))
    return new Response(String(u).endsWith('spec.json') ? JSON.stringify(spec) : 'x', { status: 200 })
  }))
  URL.createObjectURL = vi.fn(() => `blob:${++made}`)
  URL.revokeObjectURL = vi.fn((u: string) => { revoked.push(u) })
})
afterEach(() => { vi.unstubAllGlobals(); vi.mocked(engine.render).mockReset() })

it('tải tệp có đăng nhập, đổi thành blob rồi đưa cho phần render; xong thì thu hồi', async () => {
  const out = new Blob(['mp4'])
  vi.mocked(engine.render).mockResolvedValue({ blob: out, stats: {} as engine.RenderStats })
  expect(await renderMap('j1', {})).toBe(out)
  expect(urls.sort()).toEqual(['/j1/input/01.jpg', '/j1/render/du-lieu.js', '/j1/render/spec.json', '/j1/render/tieng.wav', '/j1/render/ve-tinh.jpg'])
  const o = vi.mocked(engine.render).mock.calls[0][0]
  const s = o.spec as typeof spec
  expect([s.map.data, s.map.sat, s.photos[0].img].every((u) => u.startsWith('blob:'))).toBe(true)
  expect(new Set([s.map.data, s.map.sat, s.photos[0].img]).size).toBe(3)
  expect(o.template).toBe('/khuon/ban-do-3d/')
  expect(o.audio?.byteLength).toBe(1)
  expect(revoked).toHaveLength(3)
})

it('render lỗi vẫn thu hồi blob và báo lỗi ra ngoài', async () => {
  vi.mocked(engine.render).mockRejectedValue(new Error('hỏng'))
  await expect(renderMap('j1', {})).rejects.toThrow('hỏng')
  expect(revoked).toHaveLength(3)
})
