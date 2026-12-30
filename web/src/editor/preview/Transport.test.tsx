import { fireEvent, render, screen } from '@testing-library/react'
import { resetAll, set, stores } from '../../api/db'
import { buildDemoProject } from '../../api/seed'
import { useLang } from '../../i18n'
import { handleKey } from '../shortcuts'
import { useEditor } from '../store'
import { useUi } from '../uiStore'
import { Transport } from './Transport'
import { setKeyframeHere } from './usePlayback'

const st = useEditor.getState

beforeEach(async () => {
  await resetAll()
  useLang.getState().setLang('vi')
  st().reset()
  useUi.getState().set({ liveCam: null })
  const p = buildDemoProject()
  await set(p.id, p, stores.projects)
  await st().load(p.id)
})

it('timecode, phát/dừng, lùi tiến 1 khung, về đầu cuối', () => {
  render(<Transport />)
  expect(screen.getByText('00:00.0')).toBeInTheDocument()
  fireEvent.click(screen.getByRole('button', { name: 'Phát (Space)' }))
  expect(st().playing).toBe(true)
  fireEvent.click(screen.getByRole('button', { name: 'Dừng (Space)' }))
  expect(st().playing).toBe(false)
  fireEvent.click(screen.getByRole('button', { name: 'Tiến 1 khung (→)' }))
  expect(st().playhead).toBeCloseTo(1 / 30)
  fireEvent.click(screen.getByRole('button', { name: 'Về cuối (End)' }))
  expect(st().playhead).toBeCloseTo(15)
  fireEvent.click(screen.getByRole('button', { name: 'Về đầu (Home)' }))
  expect(st().playhead).toBe(0)
})

it('K đặt keyframe từ camera kéo tay tại playhead', () => {
  st().setPlayhead(6)
  const scene = st().project!.scenes.find((s) => s.start <= 6 && s.start + s.duration > 6)!
  useUi.getState().set({ liveCam: { t: 0, center: [107.03, 10.79], altitude: 777, pitch: 33, bearing: 12 } })
  expect(setKeyframeHere()).toBe(true)
  const s = st().project!.scenes.find((x) => x.id === scene.id)!
  expect(s.kind).toBe('map')
  if (s.kind === 'map') expect(s.keys.some((k) => Math.abs(k.t - (6 - s.start)) < 1e-6 && k.altitude === 777)).toBe(true)
  expect(useUi.getState().liveCam).toBeNull()
})

it('K trên cảnh ảnh không làm gì', () => {
  st().setPlayhead(9.5)
  const before = st().project
  expect(setKeyframeHere()).toBe(false)
  expect(st().project).toBe(before)
})

it('phím Home/End', () => {
  const jump = vi.fn()
  const api = { togglePlay() {}, splitSelected() {}, removeSelected() {}, undo() {}, redo() {}, duplicateSelected() {}, copySelected() {}, paste() {}, zoomIn() {}, zoomOut() {}, keyframe() {}, step() {}, jump }
  handleKey(new KeyboardEvent('keydown', { key: 'End' }), api)
  handleKey(new KeyboardEvent('keydown', { key: 'Home' }), api)
  expect(jump.mock.calls).toEqual([['end'], ['start']])
})
