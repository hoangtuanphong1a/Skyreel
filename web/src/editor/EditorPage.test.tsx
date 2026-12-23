import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { resetAll, set, stores } from '../api/db'
import { buildDemoProject } from '../api/seed'
import { setPlan, signIn } from '../api/user'
import { useLang } from '../i18n'
import { Toaster } from '../ui/Toast'
import EditorPage from './EditorPage'
import { useEditor } from './store'

const size = (w: number, h: number) => {
  Object.defineProperty(window, 'innerWidth', { configurable: true, value: w })
  Object.defineProperty(window, 'innerHeight', { configurable: true, value: h })
}

const mount = (id: string) => render(<>
  <RouterProvider router={createMemoryRouter([
    { path: '/du-an/:id/sua', element: <EditorPage /> },
    { path: '/du-an', element: <div>Danh sách</div> },
  ], { initialEntries: [`/du-an/${id}/sua`] })} />
  <Toaster />
</>)

let id = ''
beforeEach(async () => {
  await resetAll()
  await signIn('t@skyreel.local')
  await setPlan('free')
  localStorage.removeItem('skyreel.editor.layout')
  useLang.getState().setLang('vi')
  const p = buildDemoProject()
  id = p.id
  await set(p.id, p, stores.projects)
  size(1536, 695)
})

it('mở dự án: thanh trên có tên, chuyến bay, xuất video', async () => {
  mount(id)
  expect(await screen.findByRole('button', { name: 'Xuất video' })).toBeInTheDocument()
  const name = useEditor.getState().project
  expect(screen.getByText(name!.name)).toBeInTheDocument()
  expect(screen.getByLabelText('Chuyến bay của video')).toHaveTextContent(/Trên cao|Vào nhà/)
  expect(document.documentElement.dataset.theme).toBe('editor')
  expect(screen.getAllByRole('separator')).toHaveLength(3)
})

it('đổi tên tại chỗ rồi hoàn tác bằng Ctrl+Z', async () => {
  mount(id)
  const old = (await screen.findByRole('button', { name: 'Xuất video' })) && useEditor.getState().project!.name
  await userEvent.click(screen.getByTitle('Đổi tên dự án'))
  const input = screen.getByLabelText('Đổi tên dự án')
  await userEvent.clear(input)
  await userEvent.type(input, 'Biệt thự ven sông{Enter}')
  expect(useEditor.getState().project!.name).toBe('Biệt thự ven sông')
  await userEvent.keyboard('{Control>}z{/Control}')
  expect(useEditor.getState().project!.name).toBe(old)
})

it('xuất video: gói miễn phí khoá 1080p/4K, bấm Xuất báo đang hoàn thiện', async () => {
  mount(id)
  await userEvent.click(await screen.findByRole('button', { name: 'Xuất video' }))
  const dlg = await screen.findByRole('dialog', { name: 'Xuất video' })
  expect(await screen.findByRole('radio', { name: '720p' })).toBeChecked()
  expect(screen.getByRole('radio', { name: '4K' })).toBeDisabled()
  expect(dlg).toHaveTextContent('Gói Miễn phí')
  await userEvent.click(screen.getByRole('button', { name: 'Xuất' }))
  expect(await screen.findByText('Tính năng xuất đang hoàn thiện')).toBeInTheDocument()
})

it('dự án hỏng: màn lỗi có nút về danh sách', async () => {
  await set('hong', { id: 'hong', schemaVersion: 0 }, stores.projects)
  mount('hong')
  expect(await screen.findByText('Không mở được dự án')).toBeInTheDocument()
  expect(screen.getByText('Dữ liệu hỏng hoặc thuộc phiên bản cũ.')).toBeInTheDocument()
  await userEvent.click(screen.getByRole('button', { name: 'Về danh sách' }))
  expect(await screen.findByText('Danh sách')).toBeInTheDocument()
})

it('màn dưới 1024px: báo cần màn hình lớn', async () => {
  size(900, 700)
  mount(id)
  expect(await screen.findByText('Editor cần màn hình từ 1024px')).toBeInTheDocument()
})

it('1024-1279px: bảng trái/phải thành ngăn kéo', async () => {
  size(1100, 800)
  mount(id)
  await screen.findByRole('button', { name: 'Xuất video' })
  expect(screen.queryByRole('tab', { name: 'Nguồn' })).toBeNull()
  await userEvent.click(screen.getByRole('button', { name: 'Bật/tắt bảng Nguồn' }))
  expect(screen.getByRole('tab', { name: 'Nguồn' })).toBeInTheDocument()
})

it('tiếng Anh', async () => {
  useLang.getState().setLang('en')
  mount(id)
  expect(await screen.findByRole('button', { name: 'Export' })).toBeInTheDocument()
  expect(screen.getByRole('button', { name: 'File' })).toBeInTheDocument()
})
