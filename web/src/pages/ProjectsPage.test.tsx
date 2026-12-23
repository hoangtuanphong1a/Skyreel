import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { resetAll } from '../api/db'
import * as projects from '../api/projects'
import { setPlan, signIn } from '../api/user'
import { ProjectsPage } from './ProjectsPage'

const mount = () => render(<RouterProvider router={createMemoryRouter([{ path: '/du-an', element: <ProjectsPage /> }, { path: '*', element: <div /> }], { initialEntries: ['/du-an'] })} />)
const base = { address: 'x', center: [107, 10.8] as [number, number], templateId: 've-tinh-can-ho' }

beforeEach(async () => { await resetAll(); await signIn('t@skyreel.local'); await setPlan('pro'); vi.restoreAllMocks() })

it('tìm không phân biệt dấu', async () => {
  await projects.createProject({ ...base, name: 'Căn hộ Đồng Nai' })
  await projects.createProject({ ...base, name: 'Biệt thự Thủ Đức' })
  mount()
  expect(await screen.findAllByRole('article')).toHaveLength(2)
  await userEvent.type(screen.getByLabelText('Tìm dự án'), 'dong nai')
  const cards = screen.getAllByRole('article')
  expect(cards).toHaveLength(1)
  expect(within(cards[0]).getByText('Căn hộ Đồng Nai')).toBeInTheDocument()
})

it('xoá có xác nhận', async () => {
  await projects.createProject({ ...base, name: 'Một' })
  await projects.createProject({ ...base, name: 'Hai' })
  mount()
  await screen.findAllByRole('article')
  await userEvent.click(screen.getByRole('button', { name: 'Tác vụ cho Một' }))
  await userEvent.click(screen.getByRole('menuitem', { name: 'Xoá' }))
  expect(screen.getByRole('dialog', { name: 'Xoá dự án?' })).toBeInTheDocument()
  await userEvent.click(screen.getByRole('button', { name: 'Huỷ' }))
  expect(screen.getAllByRole('article')).toHaveLength(2)
  await userEvent.click(screen.getByRole('button', { name: 'Tác vụ cho Một' }))
  await userEvent.click(screen.getByRole('menuitem', { name: 'Xoá' }))
  await userEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Xoá' }))
  await vi.waitFor(() => expect(screen.getAllByRole('article')).toHaveLength(1))
})

it('lỗi tải thì có nút Thử lại', async () => {
  vi.spyOn(projects, 'listProjects').mockRejectedValueOnce(new Error('x'))
  mount()
  expect(await screen.findByText('Không tải được danh sách')).toBeInTheDocument()
  expect(screen.getByRole('button', { name: 'Thử lại' })).toBeInTheDocument()
})

it('chưa có dự án', async () => {
  mount()
  expect(await screen.findByText('Chưa có dự án nào')).toBeInTheDocument()
})
