import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { resetAll } from '../api/db'
import * as geo from '../api/geo'
import { signIn } from '../api/user'
import { HomePage } from './HomePage'

beforeEach(async () => { await resetAll(); await signIn('t@skyreel.local') })

it('chọn địa chỉ mới bật nút, tạo xong mở editor', async () => {
  vi.spyOn(geo, 'searchPlaces').mockResolvedValue([{ name: 'Long Thành', address: 'Long Thành, Đồng Nai', center: [107.02, 10.785] }])
  const router = createMemoryRouter([{ path: '/', element: <HomePage /> }, { path: '/du-an/:id/sua', element: <p>EDITOR</p> }], { initialEntries: ['/'] })
  render(<RouterProvider router={router} />)
  const btn = screen.getByRole('button', { name: /Tạo bản nháp/ })
  expect(btn).toBeDisabled()
  await userEvent.type(screen.getByRole('combobox', { name: 'Địa chỉ dự án' }), 'long thanh')
  await userEvent.click(await screen.findByRole('option', { name: /Long Thành/ }, { timeout: 2000 }))
  await userEvent.click(screen.getByRole('radio', { name: /Lô đất nền/ }))
  expect(btn).toBeEnabled()
  await userEvent.click(btn)
  expect(await screen.findByText('EDITOR')).toBeInTheDocument()
  expect(router.state.location.pathname).toMatch(/^\/du-an\/p_.+\/sua$/)
})
