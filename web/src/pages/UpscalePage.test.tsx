import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import * as projects from '../api/projects'
import * as tools from '../api/tools'
import { ApiError } from '../api/http'
import type { Project } from '../api/types'
import { UpscalePage } from './UpscalePage'

const quote = { enabled: true, cost: 1, credits: 5, maxBytes: 10 * 1024 * 1024, maxSide: 2000 }
const png = () => new File([new Uint8Array([1, 2, 3])], 'phong.png', { type: 'image/png' })

beforeEach(() => {
  vi.spyOn(tools, 'upscaleQuote').mockResolvedValue(quote)
  vi.spyOn(projects, 'listProjects').mockResolvedValue([{ id: 'p1', name: 'Peninsula' } as Project])
  URL.createObjectURL = vi.fn(() => 'blob:x')
  URL.revokeObjectURL = vi.fn()
})
afterEach(() => vi.restoreAllMocks())

const open = () => render(<MemoryRouter><UpscalePage /></MemoryRouter>)

it('hiện giá và số dư, chọn ảnh rồi làm nét thì hiện tải về và lưu vào Tệp', async () => {
  const run = vi.spyOn(tools, 'upscale').mockResolvedValue(new Blob(['x'], { type: 'image/png' }))
  open()
  expect(await screen.findByText('Tốn 1 credit, bạn còn 5')).toBeInTheDocument()
  const btn = screen.getByRole('button', { name: 'Làm nét' })
  expect(btn).toBeDisabled()
  await userEvent.upload(screen.getByLabelText(/Chọn ảnh hoặc kéo thả/), png())
  expect(btn).toBeEnabled()
  await userEvent.click(btn)
  expect(run).toHaveBeenCalledWith(expect.any(File), 'photo')
  expect(await screen.findByRole('link', { name: /Tải về/ })).toHaveAttribute('download', 'phong-net.png')
  expect(screen.getByRole('button', { name: /Lưu vào Tệp/ })).toBeEnabled()
})

it('công cụ tắt thì khoá nút và báo', async () => {
  vi.mocked(tools.upscaleQuote).mockResolvedValue({ ...quote, enabled: false })
  open()
  expect(await screen.findByText('Công cụ đang tạm tắt')).toBeInTheDocument()
  await userEvent.upload(screen.getByLabelText(/Chọn ảnh hoặc kéo thả/), png())
  expect(screen.getByRole('button', { name: 'Làm nét' })).toBeDisabled()
})

it('thiếu credit thì khoá nút, có link bảng giá', async () => {
  vi.mocked(tools.upscaleQuote).mockResolvedValue({ ...quote, credits: 0 })
  open()
  expect(await screen.findByRole('link', { name: 'Xem bảng giá' })).toHaveAttribute('href', '/bang-gia')
  await userEvent.upload(screen.getByLabelText(/Chọn ảnh hoặc kéo thả/), png())
  expect(screen.getByRole('button', { name: 'Làm nét' })).toBeDisabled()
})

it('lỗi từ server hiện tại chỗ, nói rõ chưa trừ credit', async () => {
  vi.spyOn(tools, 'upscale').mockRejectedValue(new ApiError('Làm nét không thành công, thử lại sau.', 500))
  open()
  await screen.findByText('Tốn 1 credit, bạn còn 5')
  await userEvent.upload(screen.getByLabelText(/Chọn ảnh hoặc kéo thả/), png())
  await userEvent.click(screen.getByRole('button', { name: 'Làm nét' }))
  expect(await screen.findByRole('alert')).toHaveTextContent('Làm nét không thành công, thử lại sau. Credit chưa bị trừ.')
})

it('chưa có dự án thì khoá nút lưu và gợi ý tạo dự án', async () => {
  vi.mocked(projects.listProjects).mockResolvedValue([])
  vi.spyOn(tools, 'upscale').mockResolvedValue(new Blob(['x'], { type: 'image/png' }))
  open()
  await screen.findByText('Tốn 1 credit, bạn còn 5')
  await userEvent.upload(screen.getByLabelText(/Chọn ảnh hoặc kéo thả/), png())
  await userEvent.click(screen.getByRole('button', { name: 'Làm nét' }))
  await waitFor(() => expect(screen.getByRole('button', { name: /Lưu vào Tệp/ })).toBeDisabled())
  expect(screen.getByText('Tạo một dự án trước để lưu ảnh vào Tệp.')).toBeInTheDocument()
})
