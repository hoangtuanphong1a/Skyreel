import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { resetAll } from '../api/db'
import { signOut } from '../api/user'
import { mockApi, signInAs } from '../test/fakeUser'
import { routes } from './router'

const go = (path: string) => render(<RouterProvider router={createMemoryRouter(routes, { initialEntries: [path] })} />)

const SERVER_USER = { id: 3, fullName: 'Khách hàng mẫu', username: 'khachhang', email: null, role: 'USER', planCode: 'month', planExpiresAt: '2099-01-01T00:00:00.000Z' }

beforeEach(async () => {
  await resetAll()
  await signOut()
  mockApi({
    'GET /website-settings': { data: { siteName: 'SkyReel', phone: '0901234567', zaloUrl: null, zaloQrImage: null } },
    'POST /auth/login': (b) => {
      const { username, password } = b as { username: string; password: string }
      return username === 'khachhang' && password === 'Demo@123'
        ? { data: { accessToken: 'tok', user: SERVER_USER } }
        : { status: 401, message: 'Tài khoản hoặc mật khẩu không đúng' }
    },
  })
})
afterEach(() => { vi.unstubAllGlobals() })

it('chưa đăng nhập vào /du-an thì sang trang đăng nhập', async () => {
  go('/du-an')
  expect(await screen.findByRole('heading', { name: 'Đăng nhập' })).toBeInTheDocument()
})

it('trang đăng nhập có QR Zalo và nút nhắn Zalo, không có đăng ký', async () => {
  go('/dang-nhap')
  expect((await screen.findAllByRole('heading', { name: 'Chưa có tài khoản?' })).length).toBeGreaterThan(0)
  expect((await screen.findAllByRole('img', { name: 'Mã QR Zalo của SkyReel' })).length).toBeGreaterThan(0)
  expect(screen.getAllByRole('link', { name: /Nhắn Zalo 0901234567/ })[0]).toHaveAttribute('href', 'https://zalo.me/84901234567')
  expect(screen.queryByRole('button', { name: /Đăng ký/ })).toBeNull()
})

it('đăng nhập đúng thì về trang chủ', async () => {
  go('/dang-nhap')
  await userEvent.type(await screen.findByLabelText('Tên đăng nhập'), 'khachhang')
  await userEvent.type(screen.getByLabelText('Mật khẩu'), 'Demo@123')
  await userEvent.click(screen.getByRole('button', { name: /^Đăng nhập/ }))
  expect(await screen.findByRole('heading', { name: 'Nhìn từ trên cao, kể đến từng chi tiết' })).toBeInTheDocument()
})

it('sai mật khẩu báo lỗi của server tại chỗ', async () => {
  go('/dang-nhap')
  await userEvent.type(await screen.findByLabelText('Tên đăng nhập'), 'khachhang')
  await userEvent.type(screen.getByLabelText('Mật khẩu'), 'sai')
  await userEvent.click(screen.getByRole('button', { name: /^Đăng nhập/ }))
  expect(await screen.findByText('Tài khoản hoặc mật khẩu không đúng')).toBeInTheDocument()
})

it('bỏ trống thì nhắc nhập', async () => {
  go('/dang-nhap')
  await userEvent.click(await screen.findByRole('button', { name: /^Đăng nhập/ }))
  expect(await screen.findByText('Nhập tên đăng nhập và mật khẩu')).toBeInTheDocument()
})

it('nút con mắt hiện mật khẩu', async () => {
  go('/dang-nhap')
  const pw = await screen.findByLabelText('Mật khẩu')
  expect(pw).toHaveAttribute('type', 'password')
  await userEvent.click(screen.getByRole('button', { name: 'Hiện mật khẩu' }))
  expect(pw).toHaveAttribute('type', 'text')
})

it('đường dẫn lạ thì 404', async () => {
  go('/abc')
  expect(await screen.findByText('Không tìm thấy trang')).toBeInTheDocument()
  expect(screen.getByRole('link', { name: 'Về trang chủ' })).toBeInTheDocument()
})

it('bảng giá xem được khi chưa đăng nhập', async () => {
  go('/bang-gia')
  expect(await screen.findByRole('heading', { name: 'Bảng giá' })).toBeInTheDocument()
})

describe('trang quản trị', () => {
  const STATS = {
    customers: { total: 12, locked: 1, activePlan: 7 }, monthRevenue: 1490000, totalRevenue: 5280000, pendingOrders: 2,
    system: { uptime: 7300, heapMb: 84 },
    shortOrders: [], expiring: [], openTasks: [],
    days: Array.from({ length: 30 }, (_, i) => ({ date: `2026-12-${String(i + 1).padStart(2, '0')}`, users: 0, revenue: 0, orders: 0 })),
  }

  it('khách thường vào /quan-tri thì về trang chủ', async () => {
    signInAs('month')
    go('/quan-tri')
    expect(await screen.findByRole('heading', { name: 'Nhìn từ trên cao, kể đến từng chi tiết' })).toBeInTheDocument()
  })

  it('admin thấy số liệu tổng quan', async () => {
    signInAs(null, { role: 'ADMIN' })
    mockApi({ 'GET /admin/stats': { data: STATS } })
    go('/quan-tri')
    expect(await screen.findByRole('heading', { name: /Hôm nay cần xử lý gì\?/ })).toBeInTheDocument()
    expect(await screen.findByText('1.490.000đ')).toBeInTheDocument()
    expect(screen.getByText('API chạy 2 giờ 1 phút')).toBeInTheDocument()
    expect(screen.getByRole('navigation', { name: 'Quản trị' })).toBeInTheDocument()
  })

  it('admin xác nhận đơn chuyển tay', async () => {
    signInAs(null, { role: 'ADMIN' })
    const order = { id: 1, code: 'SRABCDEF', planCode: 'week', periods: 1, amountVnd: 99000, status: 'PENDING', expiresAt: '2099-01-01T00:00:00.000Z', createdAt: '2026-12-23T03:00:00.000Z', note: null, paidVia: null, bankRef: null, user: { id: 3, username: 'khachhang', fullName: 'Khách hàng mẫu' } }
    const calls = mockApi({
      'GET /admin/orders?status=PENDING': { data: [order] },
      'POST /admin/orders/SRABCDEF/confirm': { data: null },
    })
    vi.stubGlobal('prompt', () => 'FT123')
    go('/quan-tri/don-hang')
    await userEvent.click(await screen.findByRole('button', { name: 'Xác nhận đã trả' }))
    await vi.waitFor(() => expect(calls.find((c) => c.key === 'POST /admin/orders/SRABCDEF/confirm')?.body).toEqual({ bankRef: 'FT123' }))
  })

  it('lưu cấu hình chỉ gửi trường của form, không gửi id/createdAt/updatedAt', async () => {
    signInAs(null, { role: 'ADMIN' })
    const row = { id: 1, siteName: 'SkyReel', email: null, phone: null, zaloUrl: null, zaloQrImage: null, facebookUrl: null, tiktokUrl: null, bankCode: null, bankAccount: null, bankHolder: null, createdAt: '2026-12-01T00:00:00.000Z', updatedAt: '2026-12-01T00:00:00.000Z' }
    const calls = mockApi({ 'GET /website-settings': { data: row }, 'PATCH /website-settings': { data: row } })
    go('/quan-tri/cai-dat')
    const phone = await screen.findByLabelText('Số điện thoại hiển thị')
    await userEvent.type(phone, '0901234567')
    await userEvent.click(screen.getByRole('button', { name: 'Lưu cấu hình' }))
    await vi.waitFor(() => expect(calls.find((c) => c.key === 'PATCH /website-settings')).toBeTruthy())
    const body = calls.find((c) => c.key === 'PATCH /website-settings')!.body as Record<string, unknown>
    expect(body.phone).toBe('0901234567')
    expect(body).not.toHaveProperty('id')
    expect(body).not.toHaveProperty('createdAt')
    expect(body).not.toHaveProperty('updatedAt')
  })
})
