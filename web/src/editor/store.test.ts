import { resetAll, set, stores } from '../api/db'
import { buildDemoProject } from '../api/seed'
import { useEditor } from './store'

beforeEach(async () => {
  await resetAll()
  useEditor.getState().reset()
  const p = buildDemoProject()
  await set(p.id, p, stores.projects)
  await useEditor.getState().load(p.id)
})

it('undo/redo và nhánh mới xoá redo', () => {
  const st = useEditor.getState
  const rename = (n: string) => st().apply((p) => ({ ...p, name: n }), 'Đổi tên')
  rename('A'); rename('B'); rename('C')
  st().undo(); st().undo()
  expect(st().project?.name).toBe('A')
  st().redo()
  expect(st().project?.name).toBe('B')
  rename('X')
  expect(st().canRedo()).toBe(false)
  st().undo()
  expect(st().project?.name).toBe('B')
})

it('lịch sử tối đa 100 bước', () => {
  const st = useEditor.getState
  for (let i = 0; i < 130; i++) st().apply((p) => ({ ...p, name: 'n' + i }), 'x')
  let n = 0
  while (st().canUndo()) { st().undo(); n++ }
  expect(n).toBe(100)
})

it('dữ liệu hỏng → loadError', async () => {
  await set('hong', { id: 'hong', schemaVersion: 0 }, stores.projects)
  await useEditor.getState().load('hong')
  expect(useEditor.getState().loadError).toContain('Không mở được dự án')
  expect(useEditor.getState().project).toBeNull()
})

it('xoá mục thì bỏ khỏi vùng chọn', () => {
  const st = useEditor.getState
  const id = st().project!.texts[0].id
  st().select([{ track: 'texts', id }])
  st().removeSelected()
  expect(st().selection).toEqual([])
  expect(st().project!.texts.find((t) => t.id === id)).toBeUndefined()
})

it('setKey thay key cùng thời điểm', () => {
  const st = useEditor.getState
  const s = st().project!.scenes[0]
  st().setKey(s.id, { t: 0, center: [1, 2], altitude: 500, pitch: 10, bearing: 5 })
  const after = st().project!.scenes[0]
  expect(after.kind === 'map' && after.keys[0].altitude).toBe(500)
  expect(after.kind === 'map' && after.keys.length).toBe(s.kind === 'map' && s.keys.length)
})

it('tự lưu sau 800ms', async () => {
  vi.useFakeTimers({ toFake: ['setTimeout'] })
  useEditor.getState().apply((p) => ({ ...p, name: 'Đã lưu' }), 'x')
  expect(useEditor.getState().saveState).toBe('saving')
  await vi.advanceTimersByTimeAsync(900)
  vi.useRealTimers()
  await vi.waitFor(() => expect(useEditor.getState().saveState).toBe('saved'))
})

it('đang chọn clip khác chỗ playhead: vẫn cắt cảnh ngay dưới playhead', () => {
  const s = useEditor.getState()
  const [a, b] = s.project!.scenes
  const n = s.project!.scenes.length
  s.select([{ track: 'scenes', id: b.id }])
  s.setPlayhead(a.start + a.duration / 2)
  useEditor.getState().splitSelected()
  expect(useEditor.getState().project!.scenes).toHaveLength(n + 1)
  expect(useEditor.getState().project!.scenes[0].duration).toBeCloseTo(a.duration / 2)
})
