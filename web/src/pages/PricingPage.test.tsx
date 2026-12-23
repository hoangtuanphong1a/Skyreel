import { render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { resetAll } from '../api/db'
import { signOut } from '../api/user'
import { mockApi, signInAs } from '../test/fakeUser'
import { PricingPage } from './PricingPage'

beforeEach(async () => { await resetAll(); await signOut(); mockApi({}) })
afterEach(() => { vi.unstubAllGlobals() })

it('hiện Free và 4 gói ngày/tuần/tháng/năm, gói năm có giá gốc gạch và tiết kiệm', async () => {
  render(<MemoryRouter><PricingPage /></MemoryRouter>)
  for (const v of ['29.000đ', '99.000đ', '249.000đ', '1.990.000đ']) expect(screen.getByText(v)).toBeInTheDocument()
  expect(screen.getByText('2.988.000đ').tagName).toBe('S')
  expect(screen.getByText('Tiết kiệm 998.000đ')).toBeInTheDocument()
  expect(screen.getAllByRole('button', { name: 'Mua gói' })).toHaveLength(4)
  expect(screen.queryByText(/Miễn phí/)).toBeNull()
})

it('giá lấy từ server khi có', async () => {
  vi.unstubAllGlobals()
  mockApi({ 'GET /plans': { data: [{ code: 'day', name: 'Ngày', tagline: 'Gấp', priceVnd: 39000, compareVnd: null, durationDays: 1, maxProjects: 2, maxSeconds: 30, resolutions: ['720p'], watermark: false, aiClips: 0, brand: false, clientWork: 'no', storageMb: 1000, highlight: false, active: true }] } })
  render(<MemoryRouter><PricingPage /></MemoryRouter>)
  expect(await screen.findByText('39.000đ')).toBeInTheDocument()
  expect(screen.queryByText('99.000đ')).toBeNull()
})

it('khách đang dùng gói thấy nhãn Gói hiện tại và nút gia hạn', async () => {
  signInAs('week')
  render(<MemoryRouter><PricingPage /></MemoryRouter>)
  const card = (await screen.findByText('Gói hiện tại')).closest('div.flex.flex-col') as HTMLElement
  expect(within(card).getByRole('heading', { name: 'Gói Tuần' })).toBeInTheDocument()
  expect(within(card).getByRole('button', { name: 'Gia hạn' })).toBeInTheDocument()
})
