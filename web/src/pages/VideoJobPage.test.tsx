import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { ApiError } from '../api/http'
import * as jobs from '../api/videoJobs'
import * as map from '../lib/renderMap'
import { VideoJobPage } from './VideoJobPage'

const base = { id: 'j1', prompt: 'Kiểu video: Bản đồ 3D chung cư', agent: 'rule', step: null, progress: 100, error: null, images: [], createdAt: '', updatedAt: 'a' } as const
const job = (over: Partial<jobs.VideoJob>) => ({ ...base, style: 'ban-do-3d', status: 'REVIEW', spec: { input: {} }, stills: [], hasVoice: false, hasVideo: false, ...over }) as jobs.VideoJob

const page = () => {
  const router = createMemoryRouter([{ path: '/video/:id', element: <VideoJobPage /> }, { path: '/', element: <p>HOME</p> }], { initialEntries: ['/video/j1'] })
  render(<RouterProvider router={router} />)
  return router
}

beforeEach(() => {
  vi.spyOn(jobs, 'jobStatus').mockResolvedValue({ agentAi: true, credits: 5 })
  vi.spyOn(jobs, 'stillUrl').mockImplementation(async (_id, name) => `blob:${name}`)
  vi.spyOn(jobs, 'voiceUrl').mockResolvedValue('blob:voice')
  vi.spyOn(jobs, 'videoUrl').mockResolvedValue('blob:video')
  vi.spyOn(map, 'canRender').mockResolvedValue('browser')
})
afterEach(() => { vi.restoreAllMocks() })

it('review job shows stills, voice player and approve button', async () => {
  // server: sau khi duyệt, lần hỏi tiếp theo thấy job đã vào hàng đợi
  vi.spyOn(jobs, 'getJob').mockResolvedValueOnce(job({ stills: ['001.00.jpg', '010.50.jpg', '020.00.jpg'], hasVoice: true })).mockResolvedValue(job({ status: 'QUEUED', progress: 0 }))
  const approve = vi.spyOn(jobs, 'approveJob').mockResolvedValue(job({ status: 'QUEUED', progress: 0 }))
  page()
  const list = await screen.findByRole('list', { name: 'Ảnh tĩnh' })
  expect(await within(list).findAllByRole('img')).toHaveLength(3)
  await waitFor(() => expect(document.querySelector('audio')).toHaveAttribute('src', 'blob:voice'))
  await userEvent.click(screen.getByRole('button', { name: /Duyệt, render video/ }))
  expect(approve).toHaveBeenCalledWith('j1')
  expect(await screen.findByRole('heading', { level: 1, name: 'Đang chờ đến lượt' })).toBeInTheDocument()
})

it('bấm một ảnh tĩnh thì khung lớn hiện ảnh đó', async () => {
  vi.spyOn(jobs, 'getJob').mockResolvedValue(job({ stills: ['001.00.jpg', '010.50.jpg'] }))
  page()
  const list = await screen.findByRole('list', { name: 'Ảnh tĩnh' })
  await userEvent.click(await within(list).findByRole('button', { name: /giây 10,5/ }))
  expect(screen.getByRole('img', { name: /Xem lớn/ })).toHaveAttribute('src', 'blob:010.50.jpg')
})

it('Sửa prompt goes back to composer', async () => {
  vi.spyOn(jobs, 'getJob').mockResolvedValue(job({ stills: ['001.00.jpg'] }))
  const router = page()
  await userEvent.click(await screen.findByRole('button', { name: /Sửa prompt/ }))
  expect(await screen.findByText('HOME')).toBeInTheDocument()
  expect(router.state.location.search).toBe('?tu=j1')
})

it('editor and agent panel are hidden for ban-do-3d jobs', async () => {
  vi.spyOn(jobs, 'getJob').mockResolvedValue(job({ status: 'DONE', hasVideo: true }))
  page()
  expect(await screen.findByRole('heading', { level: 1, name: 'Video đã xong' })).toBeInTheDocument()
  await screen.findByText(/Tải MP4/)
  expect(screen.queryByText('Mở trong editor')).toBeNull()
  expect(screen.queryByText('Nhờ agent sửa bằng lời')).toBeNull()
})

it('bản cắt ghép: chỉ có tải về và sửa tiếp, khung theo cỡ đã chọn', async () => {
  vi.spyOn(jobs, 'getJob').mockResolvedValue(job({ style: 'cat-ghep', prompt: 'Nhà ven sông', status: 'DONE', hasVideo: true, spec: { edit: { size: '16:9' }, audio: [] } }))
  page()
  expect(await screen.findByRole('link', { name: 'Sửa tiếp' })).toHaveAttribute('href', '/chinh-sua?tu=j1')
  expect(screen.queryByText('Mở trong editor')).toBeNull()
  expect(screen.queryByText('Nhờ agent sửa bằng lời')).toBeNull()
  expect(screen.queryByText('Prompt đã dùng')).toBeNull()
  expect(screen.getByTestId('khung')).toHaveStyle({ aspectRatio: '16 / 9' })
})

it('video làm xong có đường sang cắt ghép', async () => {
  vi.spyOn(jobs, 'getJob').mockResolvedValue(job({ status: 'DONE', hasVideo: true }))
  page()
  expect(await screen.findByRole('link', { name: 'Cắt ghép video' })).toHaveAttribute('href', '/chinh-sua?video=j1')
})

describe('render trên máy khách', () => {
  const mp4 = new Blob(['mp4'])
  beforeEach(() => {
    vi.spyOn(map, 'canRender').mockResolvedValue('ok')
    vi.spyOn(jobs, 'getJob').mockResolvedValue(job({ stills: ['001.00.jpg'] }))
    URL.createObjectURL = vi.fn(() => 'blob:local')
    URL.revokeObjectURL = vi.fn()
  })
  const start = async () => userEvent.click(await screen.findByRole('button', { name: /Duyệt, render trên máy này/ }))

  it('bấm duyệt thì render tại chỗ, gửi lên, rồi hiện video', async () => {
    let finish!: (b: Blob) => void
    vi.spyOn(map, 'renderMap').mockImplementation((_id, o) => { o.onProgress?.(30, 60, document.createElement('canvas')); return new Promise((r) => { finish = r }) })
    const up = vi.spyOn(jobs, 'uploadVideo').mockResolvedValue(job({ status: 'DONE', hasVideo: true }))
    const server = vi.spyOn(jobs, 'approveJob')
    page(); await start()
    expect(await screen.findByRole('progressbar')).toHaveAttribute('aria-valuenow', '50')
    expect(screen.getByRole('heading', { level: 1, name: 'Đang render trên máy này' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Sửa prompt/ })).toBeNull()
    finish(mp4)
    expect(await screen.findByRole('heading', { level: 1, name: 'Video đã xong' })).toBeInTheDocument()
    expect(up).toHaveBeenCalledWith('j1', mp4)
    expect(server).not.toHaveBeenCalled()
  })

  it('huỷ giữa chừng thì về lại bước duyệt, không gửi gì', async () => {
    vi.spyOn(map, 'renderMap').mockImplementation((_id, o) => new Promise((_r, no) => { o.signal!.addEventListener('abort', () => no(o.signal!.reason)) }))
    const up = vi.spyOn(jobs, 'uploadVideo')
    page(); await start()
    await userEvent.click(await screen.findByRole('button', { name: 'Huỷ' }))
    expect(await screen.findByRole('button', { name: /Duyệt, render trên máy này/ })).toBeInTheDocument()
    expect(screen.queryByRole('alert')).toBeNull()
    expect(up).not.toHaveBeenCalled()
  })

  it('gửi lên lỗi thì giữ video: tải về được, gửi lại không render lần nữa', async () => {
    const r = vi.spyOn(map, 'renderMap').mockResolvedValue(mp4)
    const up = vi.spyOn(jobs, 'uploadVideo').mockRejectedValueOnce(new ApiError('Không kết nối được máy chủ', 0)).mockResolvedValue(job({ status: 'DONE', hasVideo: true }))
    page(); await start()
    expect(await screen.findByRole('alert')).toHaveTextContent('Không kết nối được máy chủ')
    expect(screen.getByRole('link', { name: /Tải MP4/ })).toHaveAttribute('href', 'blob:local')
    await userEvent.click(screen.getByRole('button', { name: /Lưu lại/ }))
    expect(await screen.findByRole('heading', { level: 1, name: 'Video đã xong' })).toBeInTheDocument()
    expect(r).toHaveBeenCalledTimes(1)
    expect(up).toHaveBeenCalledTimes(2)
  })

  it('render lỗi thì báo lỗi, vẫn chọn được máy chủ', async () => {
    vi.spyOn(map, 'renderMap').mockRejectedValue(new Error('Card đồ hoạ bị ngắt giữa chừng'))
    page(); await start()
    expect(await screen.findByRole('alert')).toHaveTextContent('Card đồ hoạ bị ngắt')
    expect(screen.getByRole('button', { name: /Render trên máy chủ/ })).toBeEnabled()
  })

  it('máy không có card đồ hoạ: nói rõ lý do, chỉ còn render máy chủ', async () => {
    vi.spyOn(map, 'canRender').mockResolvedValue('gpu')
    page()
    expect(await screen.findByText(/chưa dùng được card đồ hoạ/)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /render trên máy này/ })).toBeNull()
    expect(screen.getByRole('button', { name: /Duyệt, render video/ })).toBeInTheDocument()
  })
})
