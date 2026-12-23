import { fireEvent, render, screen } from '@testing-library/react'
import { resetAll, set, stores } from '../../api/db'
import { buildDemoProject } from '../../api/seed'
import { useLang } from '../../i18n'
import { useEditor } from '../store'
import { projectDuration } from '../timeline'
import { useUi } from '../uiStore'
import { Timeline } from './Timeline'

const st = useEditor.getState
const clipEl = (id: string) => document.querySelector<HTMLElement>(`[data-clip="${id}"]`)!

/** Kéo một phần tử theo trục ngang (px), qua pointer events trên window. */
function drag(el: Element, dx: number, shift = false) {
  fireEvent.pointerDown(el, { button: 0, clientX: 500, shiftKey: shift })
  fireEvent.pointerMove(window, { clientX: 500 + dx / 2 })
  fireEvent.pointerMove(window, { clientX: 500 + dx })
  fireEvent.pointerUp(window, { clientX: 500 + dx })
}

beforeEach(async () => {
  await resetAll()
  useLang.getState().setLang('vi')
  st().reset()
  const p = buildDemoProject()
  await set(p.id, p, stores.projects)
  await st().load(p.id)
  if (st().snapping) st().toggle('snapping')
  st().setZoom(80)
  for (const id of ['t1', 'v2', 'v1', 'a1', 'a2'] as const) useUi.getState().setLane(id, { hidden: false, locked: false, muted: false })
})

it('vẽ 5 track và cờ Hạ cánh', () => {
  render(<Timeline />)
  for (const n of ['T1', 'V2', 'V1', 'A1', 'A2']) expect(screen.getByText(n)).toBeInTheDocument()
  expect(screen.getByRole('button', { name: /Hạ cánh 8,0s/ })).toBeInTheDocument()
})

it('kéo clip chữ 80px = dời 1 giây, Ctrl+Z trả lại', () => {
  render(<Timeline />)
  const item = st().project!.texts[0]
  drag(clipEl(item.id), 80)
  expect(st().project!.texts.find((x) => x.id === item.id)!.start).toBeCloseTo(item.start + 1)
  st().undo()
  expect(st().project!.texts.find((x) => x.id === item.id)!.start).toBeCloseTo(item.start)
})

it('kéo mép cuối lớp bản đồ để đổi độ dài', () => {
  render(<Timeline />)
  const ov = st().project!.overlays[0]
  drag(clipEl(ov.id).querySelector('[aria-label="Kéo mép cuối"]')!, -40)
  expect(st().project!.overlays[0].duration).toBeCloseTo(ov.duration - 0.5)
})

it('bấm không kéo chỉ chọn; Shift chọn thêm', () => {
  render(<Timeline />)
  const [a, b] = st().project!.texts
  const before = st().project
  drag(clipEl(a.id), 0)
  drag(clipEl(b.id), 0, true)
  expect(st().selection.map((s) => s.id)).toEqual([a.id, b.id])
  expect(st().project).toBe(before)
})

it('kéo cờ Hạ cánh: đổi thời điểm, tổng độ dài giữ nguyên', () => {
  render(<Timeline />)
  const dur = projectDuration(st().project!)
  const t0 = st().project!.landing!.t
  drag(screen.getByRole('button', { name: /Hạ cánh/ }), 80)
  expect(st().project!.landing!.t).toBeCloseTo(t0 + 1)
  expect(projectDuration(st().project!)).toBeCloseTo(dur)
})

it('bấm thước để tua playhead', () => {
  render(<Timeline />)
  // jsdom: khung thước ở x=0, chưa cuộn; 172 cột đầu + 10 lề + 160px = 2 giây ở zoom 80
  fireEvent.pointerDown(screen.getByRole('slider', { name: /Thước thời gian/ }), { button: 0, clientX: 172 + 10 + 160 })
  fireEvent.pointerUp(window, { clientX: 342 })
  expect(st().playhead).toBeCloseTo(2)
})

it('track khoá không kéo được', () => {
  render(<Timeline />)
  fireEvent.click(screen.getByRole('button', { name: 'Khoá track Chữ, số liệu' }))
  const item = st().project!.texts[0]
  drag(clipEl(item.id), 80)
  expect(st().project!.texts[0].start).toBe(item.start)
})

it('thêm thẻ giá tại playhead', () => {
  render(<Timeline />)
  st().setPlayhead(4)
  const n = st().project!.texts.length
  fireEvent.click(screen.getByRole('button', { name: 'Thêm thẻ giá' }))
  const texts = st().project!.texts
  expect(texts).toHaveLength(n + 1)
  expect(texts[n]).toMatchObject({ kind: 'price', start: 4, text: 'Giá liên hệ' })
  expect(st().selection).toEqual([{ track: 'texts', id: texts[n].id }])
})
