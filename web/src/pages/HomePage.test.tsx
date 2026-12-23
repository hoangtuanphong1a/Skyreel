import { act, fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { resetAll } from '../api/db'
import * as geo from '../api/geo'
import { getProject } from '../api/projects'
import { signIn } from '../api/user'
import { useLang } from '../i18n'
import { HomePage } from './HomePage'

beforeEach(async () => { await resetAll(); await signIn('t@skyreel.local') })
afterEach(() => { act(() => useLang.getState().setLang('vi')) })

it('mô tả + vị trí → dựng bản nháp có số liệu rồi mở editor', async () => {
  vi.spyOn(geo, 'searchPlaces').mockResolvedValue([{ name: 'Long Thành', address: 'Long Thành, Đồng Nai', center: [107.02, 10.785] }])
  const router = createMemoryRouter([{ path: '/', element: <HomePage /> }, { path: '/du-an/:id/sua', element: <p>EDITOR</p> }], { initialEntries: ['/'] })
  render(<RouterProvider router={router} />)
  const btn = screen.getByRole('button', { name: /Bắt đầu/ })
  expect(btn).toBeDisabled()
  await userEvent.type(screen.getByLabelText('Mô tả video'), 'Căn hộ 5 phút ra cao tốc, từ 2,8 tỷ')
  expect(screen.getAllByText('5 PHÚT').length).toBeGreaterThan(0)
  await userEvent.type(screen.getByRole('combobox', { name: 'Vị trí dự án' }), 'long thanh')
  await userEvent.click(await screen.findByRole('option', { name: /Long Thành/ }, { timeout: 2000 }))
  expect(btn).toBeEnabled()
  await userEvent.click(screen.getByRole('radio', { name: /Vuông 1:1/ }))
  await userEvent.click(btn)
  expect(await screen.findByText('EDITOR')).toBeInTheDocument()
  const id = router.state.location.pathname.split('/')[2]
  const p = await getProject(id)
  expect(p.texts.map((t) => t.text)).toEqual(expect.arrayContaining(['5 PHÚT', 'Từ 2,8 tỷ']))
  expect(p.templateId).toBe('duong-toi')
  expect(p.aspect).toBe('1:1')
})

it('Tab điền ví dụ và vị trí demo', async () => {
  render(<RouterProvider router={createMemoryRouter([{ path: '/', element: <HomePage /> }], { initialEntries: ['/'] })} />)
  fireEvent.keyDown(screen.getByLabelText('Mô tả video'), { key: 'Tab' })
  expect((screen.getByLabelText('Mô tả video') as HTMLTextAreaElement).value).toContain('Long Thành')
  expect(screen.getByRole('button', { name: /Bắt đầu/ })).toBeEnabled()
})

it('review sản phẩm: không cần vị trí, tên lấy trước dấu hai chấm', async () => {
  const router = createMemoryRouter([{ path: '/', element: <HomePage /> }, { path: '/du-an/:id/sua', element: <p>EDITOR</p> }], { initialEntries: ['/'] })
  render(<RouterProvider router={router} />)
  await userEvent.click(screen.getByRole('radio', { name: /Review sản phẩm/ }))
  expect(screen.queryByRole('combobox', { name: /Vị trí/ })).toBeNull()
  await userEvent.type(screen.getByLabelText('Mô tả video'), 'Tai nghe Sora X2: pin 30 giờ, giá 1,9 triệu')
  await userEvent.click(screen.getByRole('button', { name: /Bắt đầu/ }))
  expect(await screen.findByText('EDITOR')).toBeInTheDocument()
  const p = await getProject(router.state.location.pathname.split('/')[2])
  expect(p.name).toBe('Tai nghe Sora X2')
  expect(p.templateId).toBe('review-san-pham')
  expect(p.landing).toBeNull()
  expect(p.texts.map((x) => x.text)).toEqual(expect.arrayContaining(['30 GIỜ', '1,9 triệu']))
})

it('slogan đổi theo loại video', async () => {
  render(<RouterProvider router={createMemoryRouter([{ path: '/', element: <HomePage /> }], { initialEntries: ['/'] })} />)
  expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Nhìn từ trên cao, kể đến từng chi tiết')
  await userEvent.click(screen.getByRole('radio', { name: /Review sản phẩm/ }))
  expect(await screen.findByRole('heading', { level: 1, name: /Cận cảnh từng điểm/ })).toBeInTheDocument()
  await userEvent.click(screen.getByRole('radio', { name: /Review địa điểm/ }))
  expect(await screen.findByRole('heading', { level: 1, name: /Bay tới tận cửa/ })).toBeInTheDocument()
})

it('chuyển sang tiếng Anh: giao diện và câu mẫu đổi, số liệu tiếng Anh vẫn đọc được', async () => {
  render(<RouterProvider router={createMemoryRouter([{ path: '/', element: <HomePage /> }], { initialEntries: ['/'] })} />)
  act(() => useLang.getState().setLang('en'))
  expect(await screen.findByRole('heading', { level: 1, name: /See it from above/ })).toBeInTheDocument()
  expect(screen.getByRole('button', { name: /Start/ })).toBeDisabled()
  fireEvent.keyDown(screen.getByLabelText('Describe your video'), { key: 'Tab' })
  expect((screen.getByLabelText('Describe your video') as HTMLTextAreaElement).value).toContain('Apartments in Long Thanh')
  expect(screen.getAllByText('5 MIN').length).toBeGreaterThan(0)
  expect(document.documentElement.lang).toBe('en')
})
