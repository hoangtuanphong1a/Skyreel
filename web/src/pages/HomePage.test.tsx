import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { resetAll } from '../api/db'
import * as geo from '../api/geo'
import { ApiError } from '../api/http'
import * as jobs from '../api/videoJobs'
import { getProject } from '../api/projects'
import { signInAs } from '../test/fakeUser'
import { useLang } from '../i18n'
import { HomePage } from './HomePage'

const home = (at = '/') => {
  const router = createMemoryRouter([{ path: '/', element: <HomePage /> }, { path: '/video/:id', element: <p>JOB</p> }], { initialEntries: [at] })
  return { router, ...render(<RouterProvider router={router} />) }
}
const brief = () => screen.getByLabelText('Mô tả video') as HTMLTextAreaElement

beforeEach(async () => { await resetAll(); signInAs('month') })
afterEach(() => { act(() => useLang.getState().setLang('vi')) })

it('BĐS: prompt mẫu + ảnh → gửi lên server làm video rồi mở trang tiến độ', async () => {
  const spy = vi.spyOn(jobs, 'createJob').mockResolvedValue({ id: 'job1' } as jobs.VideoJob)
  const router = createMemoryRouter([{ path: '/', element: <HomePage /> }, { path: '/video/:id', element: <p>JOB</p> }], { initialEntries: ['/'] })
  const { container } = render(<RouterProvider router={router} />)
  const btn = screen.getByRole('button', { name: /Bắt đầu/ })
  expect(btn).toBeDisabled()
  await userEvent.click(screen.getByRole('button', { name: /Dùng prompt mẫu/ }))
  expect((screen.getByLabelText('Mô tả video') as HTMLTextAreaElement).value).toContain('Kiểu video: Căn hộ')
  expect(btn).toBeDisabled() // còn thiếu ảnh
  const photo = new File(['x'], 'phoi-canh.jpg', { type: 'image/jpeg' })
  await userEvent.upload(container.querySelector('input[type=file]') as HTMLInputElement, photo)
  expect(btn).toBeEnabled()
  await userEvent.click(btn)
  expect(await screen.findByText('JOB')).toBeInTheDocument()
  expect(router.state.location.pathname).toBe('/video/job1')
  expect(spy).toHaveBeenCalledWith(expect.stringContaining('Kiểu video: Căn hộ'), [photo])
})

it('BĐS: server báo lỗi thì hiện lỗi, không chuyển trang', async () => {
  vi.spyOn(jobs, 'createJob').mockRejectedValue(new ApiError('Prompt chưa đúng khuôn, thiếu: Dự án', 400))
  const { container } = render(<RouterProvider router={createMemoryRouter([{ path: '/', element: <HomePage /> }], { initialEntries: ['/'] })} />)
  await userEvent.type(screen.getByLabelText('Mô tả video'), 'video đẹp')
  await userEvent.upload(container.querySelector('input[type=file]') as HTMLInputElement, new File(['x'], 'a.jpg', { type: 'image/jpeg' }))
  await userEvent.click(screen.getByRole('button', { name: /Bắt đầu/ }))
  expect(await screen.findByText(/thiếu: Dự án/)).toBeInTheDocument()
})

it('review địa điểm: mô tả + vị trí → dựng bản nháp rồi mở editor', async () => {
  vi.spyOn(geo, 'searchPlaces').mockResolvedValue([{ name: 'Đà Lạt', address: 'Đà Lạt, Lâm Đồng', center: [108.44, 11.94] }])
  const router = createMemoryRouter([{ path: '/', element: <HomePage /> }, { path: '/du-an/:id/sua', element: <p>EDITOR</p> }], { initialEntries: ['/'] })
  render(<RouterProvider router={router} />)
  await userEvent.click(screen.getByRole('radio', { name: /Review địa điểm/ }))
  const btn = screen.getByRole('button', { name: /Bắt đầu/ })
  expect(btn).toBeDisabled()
  await userEvent.type(screen.getByLabelText('Mô tả video'), 'Quán cà phê Mây: từ 45k')
  await userEvent.type(screen.getByRole('combobox', { name: 'Vị trí địa điểm' }), 'da lat')
  await userEvent.click(await screen.findByRole('option', { name: /Đà Lạt/ }, { timeout: 2000 }))
  expect(btn).toBeEnabled()
  await userEvent.click(screen.getByRole('radio', { name: /Vuông 1:1/ }))
  await userEvent.click(btn)
  expect(await screen.findByText('EDITOR')).toBeInTheDocument()
  const p = await getProject(router.state.location.pathname.split('/')[2])
  expect(p.aspect).toBe('1:1')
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
  expect(document.documentElement.lang).toBe('en')
})

it('choosing Bản đồ 3D fills the template prompt', async () => {
  home()
  await userEvent.click(screen.getByRole('radio', { name: /Bản đồ 3D chung cư/ }))
  expect(brief().value).toContain('Kiểu video: Bản đồ 3D chung cư')
  expect(screen.getByRole('radio', { name: /Bản đồ 3D chung cư/ })).toHaveAttribute('aria-checked', 'true')
})

it('ban-do-3d can start without images; căn hộ vẫn cần ảnh; vị trí chọn thay dòng Toạ độ', async () => {
  vi.spyOn(geo, 'searchPlaces').mockResolvedValue([{ name: 'Thủ Thiêm', address: 'Thủ Thiêm, TP.HCM', center: [106.7293, 10.7749] }])
  const spy = vi.spyOn(jobs, 'createJob').mockResolvedValue({ id: 'job3' } as jobs.VideoJob)
  const { router } = home()
  const btn = screen.getByRole('button', { name: /Bắt đầu/ })
  await userEvent.click(screen.getByRole('radio', { name: /Căn hộ/ }))
  expect(brief().value).toContain('Kiểu video: Căn hộ')
  expect(btn).toBeDisabled()
  await userEvent.click(screen.getByRole('radio', { name: /Bản đồ 3D chung cư/ }))
  expect(screen.queryByRole('dialog')).toBeNull() // prompt mẫu thì ghi đè luôn, không hỏi
  expect(btn).toBeEnabled()
  await userEvent.type(screen.getByRole('combobox', { name: 'Vị trí dự án' }), 'thu thiem')
  await userEvent.click(await screen.findByRole('option', { name: /Thủ Thiêm/ }, { timeout: 2000 }))
  await userEvent.click(btn)
  expect(await screen.findByText('JOB')).toBeInTheDocument()
  expect(router.state.location.pathname).toBe('/video/job3')
  const sent = spy.mock.calls[0][0]
  expect(sent).toContain('Toạ độ: 10.7749, 106.7293')
  expect(sent).not.toContain('vĩ độ, kinh độ')
  expect(spy.mock.calls[0][1]).toEqual([])
})

it('chip theo dòng Kiểu video khi khách tự gõ prompt', async () => {
  home()
  fireEvent.change(brief(), { target: { value: 'Kiểu video: Bản đồ 3D chung cư\nDự án: Sky Garden' } })
  expect(screen.getByRole('radio', { name: /Bản đồ 3D chung cư/ })).toHaveAttribute('aria-checked', 'true')
  expect(screen.getByRole('radio', { name: /Căn hộ/ })).toHaveAttribute('aria-checked', 'false')
})

it('đổi skill khi ô đang có chữ riêng thì hỏi trước khi ghi đè', async () => {
  home()
  await userEvent.type(brief(), 'chữ của khách')
  await userEvent.click(screen.getByRole('radio', { name: /Bản đồ 3D chung cư/ }))
  const dlg = await screen.findByRole('dialog')
  await userEvent.click(within(dlg).getByRole('button', { name: /Giữ nguyên/ }))
  expect(brief().value).toBe('chữ của khách')
  expect(screen.getByRole('radio', { name: /Bản đồ 3D chung cư/ })).toHaveAttribute('aria-checked', 'false')
  await userEvent.click(screen.getByRole('radio', { name: /Bản đồ 3D chung cư/ }))
  await userEvent.click(within(await screen.findByRole('dialog')).getByRole('button', { name: /Thay bằng prompt mẫu/ }))
  expect(brief().value).toContain('Kiểu video: Bản đồ 3D chung cư')
})

it('Sửa prompt goes back to composer with the old prompt and photos', async () => {
  const old = 'Kiểu video: Bản đồ 3D chung cư\nDự án: Savila\nToạ độ: 10.7749, 106.7293\nSố tầng: 12'
  vi.spyOn(jobs, 'getJob').mockResolvedValue({ id: 'j9', style: 'ban-do-3d', prompt: old, images: [{ name: '01.jpg' }] } as jobs.VideoJob)
  vi.spyOn(jobs, 'inputFile').mockResolvedValue(new File(['x'], '01.jpg', { type: 'image/jpeg' }))
  home('/?tu=j9')
  await waitFor(() => expect(brief().value).toBe(old))
  expect(await screen.findByText('01.jpg')).toBeInTheDocument()
  expect(screen.getByRole('radio', { name: /Bản đồ 3D chung cư/ })).toHaveAttribute('aria-checked', 'true')
  expect(jobs.inputFile).toHaveBeenCalledWith('j9', '01.jpg')
})
