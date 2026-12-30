import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { resetAll } from '../api/db'
import { addMediaFile, useMediaFiles } from '../api/media'
import { createVideoProject, getProject } from '../api/projects'
import { useLang } from '../i18n'
import * as info from '../lib/mediaInfo'
import { signInAs } from '../test/fakeUser'
import * as ex from './export/exportProject'
import { ExportDialog } from './ExportDialog'
import { dropVideo, setAudio } from './source/actions'
import { useEditor } from './store'
import { useUi } from './uiStore'

const mount = () => render(<RouterProvider router={createMemoryRouter([{ path: '/', element: <ExportDialog /> }, { path: '/video/:id', element: <p>Trang tiến độ</p> }])} />)
let mediaId = ''
beforeEach(async () => {
  await resetAll(); signInAs('month'); useLang.getState().setLang('vi'); useMediaFiles.setState({}, true)
  URL.createObjectURL = vi.fn(() => 'blob:x'); URL.revokeObjectURL = vi.fn()
  vi.spyOn(info, 'probe').mockResolvedValue({ duration: 8, width: 1080, height: 1920 })
  vi.spyOn(info, 'thumbs').mockResolvedValue([])
  const p = await createVideoProject('Nhà mẫu')
  const m = await addMediaFile(p.id, new File(['x'], 'nha.mp4', { type: 'video/mp4' }), 'video')
  mediaId = m.id
  await useEditor.getState().load(p.id)
  useEditor.getState().apply((x) => dropVideo(x, m, 0).project, 'thêm')
  useUi.getState().set({ exportOpen: true })
})
afterEach(() => { vi.restoreAllMocks(); useUi.getState().set({ exportOpen: false }); useEditor.getState().reset() })

it('xuất xong: ghi mã video vào dự án rồi sang trang tiến độ', async () => {
  const send = vi.spyOn(ex, 'exportProject').mockResolvedValue({ id: 'j9' } as never)
  const id = useEditor.getState().project!.id
  mount()
  await waitFor(() => expect(screen.getByRole('button', { name: 'Xuất' })).toBeEnabled())
  await userEvent.click(screen.getByRole('radio', { name: '720p' }))
  await userEvent.click(screen.getByRole('button', { name: 'Xuất' }))
  expect(await screen.findByText('Trang tiến độ')).toBeInTheDocument()
  expect(send.mock.calls[0][1]).toMatchObject({ res: '720p' })
  expect(await getProject(id)).toMatchObject({ status: 'exported', exports: ['j9'] })
})

it('đang tải lên thì không đóng được; lỗi thì hiện lỗi và cho xuất lại', async () => {
  let fail!: (e: Error) => void
  vi.spyOn(ex, 'exportProject').mockImplementation(() => new Promise((_, no) => { fail = no }))
  mount()
  await waitFor(() => expect(screen.getByRole('button', { name: 'Xuất' })).toBeEnabled())
  await userEvent.click(screen.getByRole('button', { name: 'Xuất' }))
  expect(screen.getByRole('button', { name: 'Đang tải lên' })).toBeDisabled()
  await userEvent.keyboard('{Escape}')
  expect(useUi.getState().exportOpen).toBe(true)
  fail(new Error('Mất kết nối'))
  expect(await screen.findByText('Mất kết nối')).toBeInTheDocument()
  expect(screen.getByRole('button', { name: 'Xuất' })).toBeEnabled()
})

it('tệp hỏng thì chặn xuất; nhạc mẫu chưa có tiếng thì báo trước', async () => {
  useEditor.getState().apply((x) => setAudio(x, 'music', 'mau', 'Nhạc mẫu'), 'nhạc')
  mount()
  expect(await screen.findByText(/thư viện âm thanh mẫu chưa có tiếng/)).toBeInTheDocument()
  useMediaFiles.setState({ [mediaId]: { state: 'error' } as never })
  expect(await screen.findByRole('alert')).toHaveTextContent('không mở được')
  expect(screen.getByRole('button', { name: 'Xuất' })).toBeDisabled()
})
