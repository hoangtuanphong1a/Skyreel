import { fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { TemplatesPage, type Mau } from './TemplatesPage'

const mk = (id: string, nhom: Mau['nhom'], kieu: string, ten: string, giong: string | null = null): Mau => ({
  id, nhom, kieu, ten: { vi: ten, en: ten }, mo: { vi: `Mô tả ${ten}`, en: `About ${ten}` },
  giong, coTieng: !!giong, thoiLuong: 63.6, video: `/mau/${id}.mp4`, bia: `/mau/${id}.jpg`,
})

const DATA: Mau[] = [
  mk('savila', 'bds', 'ban-do-3d', 'Savila trên bản đồ 3D', 'Adam bựa'),
  mk('ban-chai', 'san-pham', 'san-pham', 'Quảng cáo bàn chải điện', 'Ngọc Huyền'),
  mk('1-vu-tru', 've-tinh', 've-tinh', 'Từ vũ trụ xuống'),
]

function stubFetch(res: { ok: boolean; body?: unknown }) {
  vi.stubGlobal('fetch', vi.fn(async () => ({ ok: res.ok, status: res.ok ? 200 : 404, json: async () => res.body })))
}

afterEach(() => { vi.unstubAllGlobals() })

const view = () => render(<MemoryRouter><TemplatesPage /></MemoryRouter>)

it('đọc mau.json, nhóm theo loại và ghi kiểu, thời lượng dưới mỗi mẫu', async () => {
  stubFetch({ ok: true, body: DATA })
  view()
  expect(await screen.findByRole('heading', { name: 'Bất động sản' })).toBeInTheDocument()
  expect(screen.getByRole('heading', { name: 'Hiệu ứng vệ tinh 6 giây' })).toBeInTheDocument()
  expect(screen.getByText('3 video dựng bằng SkyReel. Rê chuột để xem trước, bấm để xem có tiếng.')).toBeInTheDocument()
  expect(screen.getByText(/^Bản đồ 3D, /)).toBeInTheDocument()
})

it('bấm nút lọc chỉ còn nhóm đã chọn', async () => {
  stubFetch({ ok: true, body: DATA })
  view()
  fireEvent.click(await screen.findByRole('button', { name: 'Sản phẩm' }))
  expect(screen.getByRole('button', { name: 'Sản phẩm' })).toHaveAttribute('aria-pressed', 'true')
  expect(screen.queryByRole('heading', { name: 'Bất động sản' })).toBeNull()
  expect(screen.getByRole('button', { name: 'Quảng cáo bàn chải điện' })).toBeInTheDocument()
})

it('bấm mẫu mở khung xem có video, giọng đọc; Esc đóng lại', async () => {
  stubFetch({ ok: true, body: DATA })
  view()
  fireEvent.click(await screen.findByRole('button', { name: 'Savila trên bản đồ 3D' }))
  const dlg = screen.getByRole('dialog', { name: 'Savila trên bản đồ 3D' })
  expect(within(dlg).getByText('Giọng Adam bựa')).toBeInTheDocument()
  expect(dlg.querySelector('video')).toHaveAttribute('src', '/mau/savila.mp4')
  fireEvent.keyDown(document, { key: 'Escape' })
  expect(screen.queryByRole('dialog')).toBeNull()
})

it('không có mau.json thì hiện trạng thái trống', async () => {
  stubFetch({ ok: false })
  view()
  expect(await screen.findByText('Chưa có mẫu')).toBeInTheDocument()
})
