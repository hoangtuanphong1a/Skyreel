import { inputFile } from './videoJobs'

afterEach(() => { vi.unstubAllGlobals() })

it('inputFile bỏ tiền tố "input/" của tên ảnh server lưu, File mang tên gọn', async () => {
  const urls: string[] = []
  vi.stubGlobal('fetch', vi.fn(async (u: string) => { urls.push(String(u)); return new Response(new Blob(['x']), { status: 200, headers: { 'Content-Type': 'image/jpeg' } }) }))
  const f = await inputFile('j9', 'input/01.jpg')
  expect(urls[0]).toMatch(/\/video-jobs\/j9\/input\/01\.jpg$/)
  expect(f.name).toBe('01.jpg')
  expect(f.type).toBe('image/jpeg')
})
