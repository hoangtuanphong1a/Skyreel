import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router'
import * as jobs from '../api/videoJobs'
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
