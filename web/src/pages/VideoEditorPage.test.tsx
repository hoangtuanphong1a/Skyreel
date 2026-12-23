import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router'
import * as jobs from '../api/videoJobs'
import { VideoEditorPage } from './VideoEditorPage'

const spec = {
  style: 'can-ho',
  place: { label: 'Quận 2', stills: { levels: [{ z: 10, img: 'a' }, { z: 14, img: 'b' }], zStart: 10, zEnd: 17, dur: 6 } },
  title: ['Peninsula', 'Thủ Thiêm'],
  hero: { img: 'input/01.png', chip: 'Phối cảnh' },
  price: { value: '4,3', unit: 'tỷ' },
  specs: [['Diện tích', '72 m²']],
}
const job = { id: 'j1', status: 'DONE', hasVideo: false, updatedAt: 'x', spec } as unknown as jobs.VideoJob

beforeEach(() => {
  vi.spyOn(jobs, 'getJob').mockResolvedValue(job)
})
afterEach(() => vi.restoreAllMocks())

const open = () => render(
  <MemoryRouter initialEntries={['/video/j1/sua']}>
    <Routes><Route path="/video/:id/sua" element={<VideoEditorPage />} /></Routes>
  </MemoryRouter>,
)

it('liệt kê cảnh theo spec, sửa chữ rồi lưu gửi spec mới', async () => {
  const save = vi.spyOn(jobs, 'updateSpec').mockResolvedValue({ ...job, status: 'QUEUED' })
  open()
  expect(await screen.findByRole('button', { name: /Vệ tinh/ })).toHaveAttribute('aria-pressed', 'true')
  expect(screen.getByRole('button', { name: /Phối cảnh/ })).toBeInTheDocument()
  expect(screen.getByRole('button', { name: /Giá/ })).toBeInTheDocument()
  expect(screen.queryByRole('button', { name: /Mặt bằng/ })).not.toBeInTheDocument()

  const btn = screen.getByRole('button', { name: /Lưu và làm lại video/ })
  expect(btn).toBeDisabled()
  const line = screen.getByLabelText('Tiêu đề dòng 1')
  await userEvent.clear(line)
  await userEvent.type(line, 'Đảo Kim Cương')
  expect(btn).toBeEnabled()
  await userEvent.click(btn)
  expect(save).toHaveBeenCalledWith('j1', expect.objectContaining({ title: ['Đảo Kim Cương', 'Thủ Thiêm'] }))
})

it('cảnh Giá: thêm và xoá thông số', async () => {
  open()
  await userEvent.click(await screen.findByRole('button', { name: /Giá/ }))
  expect(screen.getAllByLabelText('Tên thông số')).toHaveLength(1)
  await userEvent.click(screen.getByRole('button', { name: /Thêm thông số/ }))
  expect(screen.getAllByLabelText('Tên thông số')).toHaveLength(2)
  await userEvent.click(screen.getAllByRole('button', { name: 'Xoá thông số' })[0])
  expect(screen.getAllByLabelText('Tên thông số')).toHaveLength(1)
})
