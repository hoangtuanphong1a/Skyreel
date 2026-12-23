import { fireEvent, render, screen, within } from '@testing-library/react'
import { resetAll, set, stores } from '../../api/db'
import { buildDemoProject } from '../../api/seed'
import { signIn } from '../../api/user'
import { useLang } from '../../i18n'
import { useEditor } from '../store'
import { PhotoSource } from './PhotoSource'

const st = useEditor.getState

beforeAll(() => {
  // Blob lưu qua fake-indexeddb không còn là Blob gốc của Node: thay createObjectURL
  vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:test')
})

beforeEach(async () => {
  await resetAll()
  await signIn('t@skyreel.local')
  useLang.getState().setLang('vi')
  st().reset()
  const p = buildDemoProject()
  await set(p.id, p, stores.projects)
  await st().load(p.id)
})

const dropFiles = (files: File[]) => {
  const zone = screen.getByTestId('image-input').parentElement!.querySelector('[role="button"]')!
  fireEvent.drop(zone, { dataTransfer: { files, types: ['Files'] } })
}

it('thả PDF thì báo chỉ nhận ảnh JPG, PNG hoặc WebP', async () => {
  render(<PhotoSource />)
  dropFiles([new File(['x'], 'bang-gia.pdf', { type: 'application/pdf' })])
  expect(await screen.findByText(/Chỉ nhận ảnh JPG, PNG hoặc WebP/)).toBeInTheDocument()
  expect(screen.queryByTestId('photo-tile')).toBeNull()
})

it('thả ảnh hợp lệ thì hiện ô ảnh nhãn Khác, bấm dấu cộng điền vào cảnh ảnh trống', async () => {
  render(<PhotoSource />)
  dropFiles([new File(['x'], 'phoi-canh.jpg', { type: 'image/jpeg' })])
  const tile = await screen.findByTestId('photo-tile')
  expect(within(tile).getByRole('button', { name: /Khác/ })).toBeInTheDocument()

  const empty = st().project!.scenes.find((s) => s.kind === 'photo' && !s.assetId)!
  st().setPlayhead(empty.start + 0.1)
  fireEvent.click(within(tile).getByRole('button', { name: 'Thêm phoi-canh.jpg vào video' }))
  const filled = st().project!.scenes.find((s) => s.id === empty.id)
  expect(filled?.kind === 'photo' && filled.assetId).toBeTruthy()
  expect(st().selection).toEqual([{ track: 'scenes', id: empty.id }])
})
