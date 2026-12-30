import * as info from '../lib/mediaInfo'
import { resetAll } from './db'
import { addMediaFile, addMediaJob, deleteMediaOf, listMedia, openMedia, useMediaFiles } from './media'
import { createVideoProject } from './projects'
import type { Project } from './types'
import * as jobs from './videoJobs'
import { signInAs } from '../test/fakeUser'

const mp4 = () => new File(['x'], 'nha.mp4', { type: 'video/mp4' })
const using = (id: string, mediaId: string) => ({ id, scenes: [{ kind: 'video', mediaId }], audio: [] }) as unknown as Project
beforeEach(async () => {
  await resetAll(); signInAs('month'); useMediaFiles.setState({}, true)
  URL.createObjectURL = vi.fn(() => 'blob:x'); URL.revokeObjectURL = vi.fn()
  vi.spyOn(info, 'probe').mockResolvedValue({ duration: 8, width: 1080, height: 1920 })
  vi.spyOn(info, 'thumbs').mockResolvedValue(['t'])
  vi.spyOn(jobs, 'videoUrl').mockResolvedValue('blob:job')
})
afterEach(() => { vi.restoreAllMocks() })

it('đóng tab mở lại vẫn mở được tệp đã tải lên; tệp mất thì báo lỗi', async () => {
  const m = await addMediaFile('p1', mp4(), 'video')
  useMediaFiles.setState({}, true)
  await Promise.all([openMedia(m.id), openMedia(m.id), openMedia('khong-co')])
  expect(useMediaFiles.getState()[m.id]).toMatchObject({ state: 'ready', url: 'blob:x' })
  expect(useMediaFiles.getState()['khong-co'].state).toBe('error')
})

it('video SkyReel thêm lần hai không tải lại', async () => {
  const a = await addMediaJob('p1', 'j1', 'Savila'), b = await addMediaJob('p1', 'j1', 'Savila')
  expect(b.id).toBe(a.id)
  expect(jobs.videoUrl).toHaveBeenCalledTimes(1)
})

it('tệp quá lớn hoặc trình duyệt không mở được thì báo lỗi, không lưu', async () => {
  const big = mp4(); Object.defineProperty(big, 'size', { value: 301 * 1024 * 1024 })
  await expect(addMediaFile('p1', big, 'video')).rejects.toMatchObject({ code: 'big' })
  vi.mocked(info.probe).mockRejectedValue(new Error('media'))
  await expect(addMediaFile('p1', mp4(), 'video')).rejects.toMatchObject({ code: 'open' })
  expect(await listMedia(using('p1', '-'))).toEqual([])
})

it('xoá dự án gốc không làm mất video của bản nhân bản', async () => {
  const chung = await addMediaFile('goc', mp4(), 'video'); await addMediaFile('goc', mp4(), 'video')
  await deleteMediaOf('goc', [using('goc', chung.id), using('ban-sao', chung.id)])
  expect((await listMedia(using('ban-sao', chung.id))).map((m) => m.id)).toEqual([chung.id])
  expect(await listMedia(using('goc', '-'))).toHaveLength(1)
})

it('dự án video trống: chưa có cảnh, mở được bằng editor cũ', async () => {
  const p = await createVideoProject('Phim')
  expect(p).toMatchObject({ name: 'Phim', schemaVersion: 1, scenes: [], audio: [], landing: null, aspect: '9:16' })
})
