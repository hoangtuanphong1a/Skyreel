import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { StrictMode } from 'react'
import { createMemoryRouter, RouterProvider, useParams } from 'react-router'
import { resetAll } from '../api/db'
import { useMediaFiles } from '../api/media'
import { createVideoProject, getProject, listProjects, saveProject } from '../api/projects'
import * as jobs from '../api/videoJobs'
import { useLang } from '../i18n'
import * as info from '../lib/mediaInfo'
import { signInAs } from '../test/fakeUser'
import { OpenEditorPage } from './OpenEditorPage'

function Editor() { return <p>editor {useParams().id}</p> }
const mount = (q = '') => render(<StrictMode><RouterProvider router={createMemoryRouter([
  { path: '/chinh-sua', element: <OpenEditorPage /> }, { path: '/du-an/:id/sua', element: <Editor /> }, { path: '/du-an', element: <p>Danh sách</p> },
], { initialEntries: [`/chinh-sua${q}`] })} /></StrictMode>)

beforeEach(async () => {
  await resetAll(); useLang.getState().setLang('vi'); useMediaFiles.setState({}, true); signInAs('year')
  vi.spyOn(info, 'probe').mockResolvedValue({ duration: 8, width: 1080, height: 1920 })
  vi.spyOn(info, 'thumbs').mockResolvedValue([])
  vi.spyOn(jobs, 'videoUrl').mockResolvedValue('blob:j')
  vi.spyOn(jobs, 'getJob').mockResolvedValue({ id: 'j1', style: 'can-ho', prompt: 'Căn hộ Savila' } as never)
})
afterEach(() => { vi.restoreAllMocks() })

it('chưa có dự án: tạo đúng một dự án rồi vào editor', async () => {
  mount()
  await screen.findByText(/^editor /)
  expect(await listProjects()).toHaveLength(1)
})

it('có dự án rồi: mở lại dự án đó, không tạo thêm', async () => {
  const p = await createVideoProject('Cũ')
  mount()
  expect(await screen.findByText(`editor ${p.id}`)).toBeInTheDocument()
  expect(await listProjects()).toHaveLength(1)
})

it('đưa video đã làm vào editor; lần hai mở lại đúng dự án đó', async () => {
  const a = mount('?video=j1')
  await screen.findByText(/^editor /)
  const [p] = await listProjects()
  expect((await getProject(p.id)).scenes).toMatchObject([{ kind: 'video' }])
  a.unmount(); mount('?video=j1')
  expect(await screen.findByText(`editor ${p.id}`)).toBeInTheDocument()
  expect(await listProjects()).toHaveLength(1)
})

it('sửa tiếp: về dự án đã xuất ra video, dù không phải dự án mới nhất', async () => {
  const p = await createVideoProject('Đã xuất')
  await saveProject({ ...p, exports: ['j7'] })
  await createVideoProject('Mới hơn')
  mount('?tu=j7')
  expect(await screen.findByText(`editor ${p.id}`)).toBeInTheDocument()
})

it('hết lượt tạo dự án: cho thêm video vào dự án đang có', async () => {
  signInAs(null)
  const p = await createVideoProject('Nhà A')
  mount('?video=j1')
  await userEvent.click(await screen.findByRole('button', { name: 'Thêm vào "Nhà A"' }))
  expect(await screen.findByText(`editor ${p.id}`)).toBeInTheDocument()
  expect((await getProject(p.id)).scenes).toHaveLength(1)
})
