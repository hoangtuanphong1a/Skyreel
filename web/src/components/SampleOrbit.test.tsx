import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import type { Mau } from '../pages/TemplatesPage'
import { SampleOrbit } from './SampleOrbit'

const mau = (id: string, vi: string): Mau => ({
  id, nhom: 'bds', kieu: 'ban-do-3d', ten: { vi, en: vi }, mo: { vi: 'mô tả', en: 'desc' },
  giong: null, coTieng: false, thoiLuong: 30, video: `/mau/${id}.mp4`, bia: `/mau/${id}.jpg`,
})
const LIST = [mau('a', 'Mẫu A'), mau('b', 'Mẫu B'), mau('c', 'Mẫu C')]

function mockFetch(ok: boolean) {
  vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(ok ? JSON.stringify(LIST) : '', { status: ok ? 200 : 404 }))
}
const ui = () => render(<MemoryRouter><SampleOrbit /></MemoryRouter>)

afterEach(() => vi.restoreAllMocks())

it('không có danh sách mẫu thì không hiện gì', async () => {
  mockFetch(false)
  const { container } = ui()
  await act(async () => {})
  expect(container).toBeEmptyDOMElement()
})

it('khung giữa phát mẫu đầu, phím mũi tên chuyển sang mẫu kế', async () => {
  mockFetch(true)
  ui()
  const ring = await screen.findByRole('group', { name: /Mẫu video/ })
  expect(screen.getByRole('button', { name: 'Xem lớn: Mẫu A' })).toBeInTheDocument()
  fireEvent.keyDown(ring, { key: 'ArrowRight' })
  await waitFor(() => expect(screen.getByRole('button', { name: 'Xem lớn: Mẫu B' })).toBeInTheDocument(), { timeout: 3000 })
})

it('Enter mở màn xem lớn, mũi tên đổi mẫu trong đó, Esc đóng', async () => {
  mockFetch(true)
  ui()
  const ring = await screen.findByRole('group', { name: /Mẫu video/ })
  fireEvent.keyDown(ring, { key: 'Enter' })
  expect(screen.getByRole('dialog', { name: 'Mẫu A' })).toBeInTheDocument()
  fireEvent.keyDown(document, { key: 'ArrowRight' })
  expect(await screen.findByRole('dialog', { name: 'Mẫu B' })).toBeInTheDocument()
  fireEvent.keyDown(document, { key: 'Escape' })
  expect(screen.queryByRole('dialog')).toBeNull()
})
