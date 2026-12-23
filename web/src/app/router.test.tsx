import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { resetAll } from '../api/db'
import { signOut } from '../api/user'
import { routes } from './router'

const go = (path: string) => render(<RouterProvider router={createMemoryRouter(routes, { initialEntries: [path] })} />)

beforeEach(async () => { await resetAll(); await signOut() })

it('chưa đăng nhập vào /du-an thì sang trang đăng nhập', async () => {
  go('/du-an')
  expect(await screen.findByRole('heading', { name: 'Đăng nhập' })).toBeInTheDocument()
})

it('đăng nhập xong về trang chủ', async () => {
  go('/dang-nhap')
  await userEvent.type(await screen.findByLabelText('Email'), 'nhanvien@congty.vn')
  await userEvent.click(screen.getByRole('button', { name: /Đăng nhập/ }))
  expect(await screen.findByRole('heading', { name: 'Nhìn từ trên cao, kể đến từng chi tiết' })).toBeInTheDocument()
})

it('email sai định dạng báo lỗi tại chỗ', async () => {
  go('/dang-nhap')
  await userEvent.type(await screen.findByLabelText('Email'), 'abc')
  await userEvent.click(screen.getByRole('button', { name: /Đăng nhập/ }))
  expect(await screen.findByText('Email chưa đúng định dạng')).toBeInTheDocument()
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
