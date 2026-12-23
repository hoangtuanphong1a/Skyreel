import { render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router'
import { resetAll } from '../api/db'
import { mockApi, signInAs } from '../test/fakeUser'
import { CheckoutPage } from './CheckoutPage'

// Số tài khoản giả, chỉ dùng trong test.
const BANK = { bankCode: 'MB', bankAccount: '123456789', bankHolder: 'SKYREEL TEST' }
const order = (status: string, payment = BANK) => ({
  code: 'SRABCD23', planCode: 'week', periods: 1, amountVnd: 249000, status,
  expiresAt: new Date(Date.now() + 864e5).toISOString(), paidAt: null, createdAt: new Date().toISOString(),
  plan: { code: 'week', name: 'Tuần', durationDays: 7 }, payment,
})
const mount = (path = '/thanh-toan/week') => render(
  <MemoryRouter initialEntries={[path]}><Routes><Route path="/thanh-toan/:plan" element={<CheckoutPage />} /></Routes></MemoryRouter>,
)

beforeEach(async () => { await resetAll(); signInAs(null) })
afterEach(() => { vi.unstubAllGlobals() })

it('tạo đơn rồi hiện QR VietQR đúng số tiền và nội dung chuyển khoản', async () => {
  const calls = mockApi({ 'POST /orders': { data: order('PENDING') } })
  mount()
  const img = await screen.findByRole('img', { name: 'Mã QR chuyển khoản cho đơn này' })
  const url = new URL(img.getAttribute('src')!)
  expect(url.pathname).toBe('/image/MB-123456789-compact2.png')
  expect(url.searchParams.get('amount')).toBe('249000')
  expect(url.searchParams.get('addInfo')).toBe('SRABCD23')
  expect(screen.getByText('SRABCD23')).toBeInTheDocument()
  expect(calls[0]).toEqual({ key: 'POST /orders', body: { planCode: 'week', periods: 1 } })
})

it('tải lại trang có mã đơn thì đọc đơn cũ, đơn đã trả hiện gói đã mở', async () => {
  const calls = mockApi({ 'GET /orders/SRABCD23': { data: order('PAID') } })
  mount('/thanh-toan/week?don=SRABCD23')
  expect(await screen.findByText('Đã nhận tiền, gói đã mở')).toBeInTheDocument()
  expect(calls.some((c) => c.key === 'POST /orders')).toBe(false)
})

it('chưa cấu hình ngân hàng thì báo, không vẽ QR', async () => {
  mockApi({ 'POST /orders': { data: order('PENDING', { bankCode: null, bankAccount: null, bankHolder: null } as never) } })
  mount()
  expect(await screen.findByText(/Chưa cấu hình tài khoản nhận tiền/)).toBeInTheDocument()
  expect(screen.queryByRole('img', { name: 'Mã QR chuyển khoản cho đơn này' })).toBeNull()
})

it('đang có gói khác thì cảnh báo sẽ thay gói hiện tại', async () => {
  signInAs('month')
  mockApi({ 'POST /orders': { data: order('PENDING') } })
  mount()
  expect(await screen.findByText(/Mua gói này sẽ thay gói hiện tại/)).toBeInTheDocument()
})

it('gói lạ trên URL thì báo không tồn tại', async () => {
  mockApi({})
  mount('/thanh-toan/vip')
  expect(await screen.findByText('Gói này không tồn tại.')).toBeInTheDocument()
})
