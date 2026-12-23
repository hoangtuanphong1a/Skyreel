import { fireEvent, render as rtlRender, screen } from '@testing-library/react'
import type { ReactElement } from 'react'
import { MemoryRouter } from 'react-router'
import { resetAll, set, stores } from '../../api/db'
import { buildDemoProject } from '../../api/seed'
import { signIn } from '../../api/user'
import { useLang } from '../../i18n'
import { useEditor } from '../store'
import { normalize } from '../timeline'
import { Inspector } from './Inspector'

const st = useEditor.getState
const render = (ui: ReactElement) => rtlRender(<MemoryRouter>{ui}</MemoryRouter>)

async function open(stretch = 0) {
  let p = buildDemoProject()
  if (stretch) {
    const last = p.scenes[p.scenes.length - 1]
    p = normalize(p, p.scenes.map((s) => (s.id === last.id ? { ...s, duration: s.duration + stretch } : s)))
  }
  await set(p.id, p, stores.projects)
  await st().load(p.id)
}

beforeEach(async () => {
  await resetAll()
  await signIn('t@skyreel.local')
  useLang.getState().setLang('vi')
  st().reset()
})

it('sửa số lớn của thẻ: store đổi, undo trả lại', async () => {
  await open()
  const item = st().project!.texts.find((x) => x.text === '1.200 CĂN')!
  st().select([{ track: 'texts', id: item.id }])
  render(<Inspector />)
  const box = screen.getByLabelText('Số lớn') as HTMLInputElement
  expect(box.value).toBe('1.200 CĂN')
  fireEvent.change(box, { target: { value: '1.300 CĂN' } })
  fireEvent.blur(box)
  expect(st().project!.texts.find((x) => x.id === item.id)!.text).toBe('1.300 CĂN')
  st().undo()
  expect(st().project!.texts.find((x) => x.id === item.id)!.text).toBe('1.200 CĂN')
})

it('chọn cảnh bản đồ: thấy độ cao, nghiêng, hướng nhìn; sửa độ cao đặt keyframe tại playhead', async () => {
  await open()
  const scene = st().project!.scenes.find((s) => s.kind === 'map')!
  st().setPlayhead(scene.start + 1)
  st().select([{ track: 'scenes', id: scene.id }])
  render(<Inspector />)
  expect(screen.getByLabelText('Nghiêng')).toBeInTheDocument()
  expect(screen.getByLabelText('Hướng nhìn')).toBeInTheDocument()
  const alt = screen.getByLabelText('Độ cao') as HTMLInputElement
  fireEvent.change(alt, { target: { value: '900' } })
  fireEvent.blur(alt)
  const after = st().project!.scenes.find((s) => s.id === scene.id)!
  expect(after.kind === 'map' && after.keys.some((k) => Math.abs(k.t - 1) < 0.01 && k.altitude === 900)).toBe(true)
})

it('không chọn gì, gói miễn phí, dự án 25s: cảnh báo vượt gói', async () => {
  await open(10)
  render(<Inspector />)
  expect(await screen.findByText(/Gói Miễn phí chỉ xuất tối đa 15 giây/)).toBeInTheDocument()
  expect(screen.getByRole('link', { name: 'Xem bảng giá' })).toHaveAttribute('href', '/bang-gia')
})

it('chọn nhiều: đếm số mục, Xoá xoá hết', async () => {
  await open()
  const [a, b] = st().project!.texts
  st().select([{ track: 'texts', id: a.id }, { track: 'texts', id: b.id }])
  render(<Inspector />)
  expect(screen.getByText('Đã chọn 2 mục')).toBeInTheDocument()
  fireEvent.click(screen.getByRole('button', { name: 'Xoá' }))
  expect(st().project!.texts.some((x) => x.id === a.id || x.id === b.id)).toBe(false)
})

it('chọn cờ hạ cánh: đổi kiểu chuyển vào nhà', async () => {
  await open()
  st().selectLanding()
  render(<Inspector />)
  fireEvent.click(screen.getByRole('radio', { name: 'Lật cảnh' }))
  expect(st().project!.landing?.style).toBe('flip')
})
