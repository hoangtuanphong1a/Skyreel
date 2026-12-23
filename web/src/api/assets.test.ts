import { resetAll } from './db'
import { addAsset, listAssets, storageUsedBytes } from './assets'
import { signInAs } from '../test/fakeUser'
import { UploadError } from './types'

const MB = 1024 * 1024
const fakeFile = (name: string, type: string, size: number) => {
  const f = new File([new Uint8Array(1)], name, { type })
  Object.defineProperty(f, 'size', { value: size })
  return f
}

beforeEach(async () => { await resetAll(); signInAs('day') })

it('từ chối file không phải ảnh', async () => {
  const err = await addAsset('p1', fakeFile('a.pdf', 'application/pdf', 1000), 'khac').catch((e) => e)
  expect(err).toBeInstanceOf(UploadError)
  expect(err.reason).toBe('type')
  expect(err.message).toBe('Chỉ nhận ảnh JPG, PNG hoặc WebP')
})

it('từ chối HEIC', async () => {
  const err = await addAsset('p1', fakeFile('a.heic', 'image/heic', 1000), 'khac').catch((e) => e)
  expect(err.reason).toBe('type')
})

it('từ chối ảnh trên 25 MB', async () => {
  const err = await addAsset('p1', fakeFile('a.jpg', 'image/jpeg', 26 * MB), 'khac').catch((e) => e)
  expect(err.reason).toBe('size')
})

it('từ chối khi vượt dung lượng gói Ngày (1 GB)', async () => {
  for (let i = 0; i < 41; i++) await addAsset('p1', fakeFile(`a${i}.jpg`, 'image/jpeg', 24 * MB), 'khac')
  expect(await storageUsedBytes()).toBe(41 * 24 * MB)
  const err = await addAsset('p1', fakeFile('z.jpg', 'image/jpeg', 24 * MB), 'khac').catch((e) => e)
  expect(err.reason).toBe('quota')
  expect(await listAssets('p1')).toHaveLength(41)
})

it('chưa có gói thì dùng Free: tải được tới 500 MB', async () => {
  signInAs(null)
  for (let i = 0; i < 20; i++) await addAsset('p1', fakeFile(`a${i}.jpg`, 'image/jpeg', 24 * MB), 'khac')
  const err = await addAsset('p1', fakeFile('z.jpg', 'image/jpeg', 24 * MB), 'khac').catch((e) => e)
  expect(err.reason).toBe('quota')
  expect(err.message).toBe('Đã hết dung lượng gói Free (500 MB)')
})
