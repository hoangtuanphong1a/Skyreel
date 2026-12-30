import { inputFile, uploadVideo } from './videoJobs'

afterEach(() => { vi.unstubAllGlobals() })

it('inputFile bỏ tiền tố "input/" của tên ảnh server lưu, File mang tên gọn', async () => {
  const urls: string[] = []
  vi.stubGlobal('fetch', vi.fn(async (u: string) => { urls.push(String(u)); return new Response(new Blob(['x']), { status: 200, headers: { 'Content-Type': 'image/jpeg' } }) }))
  const f = await inputFile('j9', 'input/01.jpg')
  expect(urls[0]).toMatch(/\/video-jobs\/j9\/input\/01\.jpg$/)
  expect(f.name).toBe('01.jpg')
  expect(f.type).toBe('image/jpeg')
})

it('uploadVideo hỏi job trước (làm mới phiên nếu hết hạn), rồi PUT nguyên tệp mp4', async () => {
  const calls: [string, string, unknown][] = []
  vi.stubGlobal('fetch', vi.fn(async (u: string, i: RequestInit) => {
    calls.push([String(u).replace(/^.*\/video-jobs/, ''), i.method!, i.body])
    return new Response(JSON.stringify({ status: 'success', data: { id: 'j9', status: i.method === 'PUT' ? 'DONE' : 'REVIEW' } }), { status: 200 })
  }))
  const b = new Blob(['x'], { type: 'video/mp4' })
  expect((await uploadVideo('j9', b)).status).toBe('DONE')
  expect(calls.map((c) => c.slice(0, 2))).toEqual([['/j9', 'GET'], ['/j9/video', 'PUT']])
  expect(calls[1][2]).toBe(b)
})
