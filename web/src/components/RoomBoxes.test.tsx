import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import * as jobs from '../api/videoJobs'
import { RoomBoxes } from './RoomBoxes'

const job = {
  id: 'j1', status: 'DONE', updatedAt: 'x',
  spec: { style: 'can-ho', plan: { img: 'input/03.png' }, rooms: [{ name: 'Phòng khách', img: 'input/04.png' }, { name: 'Bếp', img: 'input/05.png' }] },
} as unknown as jobs.VideoJob

beforeEach(() => {
  vi.spyOn(jobs, 'inputUrl').mockImplementation(async (_id, p) => `blob:${p}`)
  // ảnh layout hiển thị 200x100 tại (0,0)
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue({ left: 0, top: 0, width: 200, height: 100, right: 200, bottom: 100, x: 0, y: 0, toJSON: () => ({}) })
  HTMLElement.prototype.setPointerCapture = () => {}
})
afterEach(() => vi.restoreAllMocks())

const drag = (el: Element, from: [number, number], to: [number, number]) => {
  fireEvent.pointerDown(el, { clientX: from[0], clientY: from[1], pointerId: 1 })
  fireEvent.pointerMove(el, { clientX: to[0], clientY: to[1], pointerId: 1 })
  fireEvent.pointerUp(el, { clientX: to[0], clientY: to[1], pointerId: 1 })
}

it('kéo ô trên layout → ô theo tỉ lệ ảnh, tự chuyển phòng kế, lưu gửi spec có box', async () => {
  const save = vi.spyOn(jobs, 'updateSpec').mockResolvedValue({ ...job, status: 'QUEUED' })
  const onSaved = vi.fn()
  render(<RoomBoxes job={job} onSaved={onSaved} />)
  const img = await screen.findByAltText('Ảnh layout căn hộ')
  const area = img.parentElement!
  expect(screen.getByText('0/2 phòng đã khoanh')).toBeInTheDocument()
  expect(screen.getByRole('button', { name: /Lưu và làm lại video/ })).toBeDisabled()

  drag(area, [20, 10], [100, 60])
  expect(screen.getByText('1/2 phòng đã khoanh')).toBeInTheDocument()
  expect(screen.getByRole('button', { name: /2\. Bếp/ })).toHaveAttribute('aria-pressed', 'true')

  drag(area, [2, 2], [3, 3]) // quá nhỏ, coi như bấm nhầm
  expect(screen.getByText('1/2 phòng đã khoanh')).toBeInTheDocument()

  await userEvent.click(screen.getByRole('button', { name: /Lưu và làm lại video/ }))
  const sent = save.mock.calls[0][1] as { rooms: { box?: number[] }[] }
  expect(sent.rooms[0].box).toEqual([0.1, 0.1, 0.4, 0.5])
  expect(sent.rooms[1].box).toBeUndefined()
  expect(onSaved).toHaveBeenCalled()
})

it('xoá ô của phòng đang chọn', async () => {
  const withBox = { ...job, spec: { ...job.spec, rooms: [{ name: 'Phòng khách', box: [0.1, 0.1, 0.2, 0.2] }] } } as unknown as jobs.VideoJob
  render(<RoomBoxes job={withBox} onSaved={() => {}} />)
  await screen.findByAltText('Ảnh layout căn hộ')
  expect(screen.getByText('1/1 phòng đã khoanh')).toBeInTheDocument()
  await userEvent.click(screen.getByRole('button', { name: /Xoá ô/ }))
  expect(screen.getByText('0/1 phòng đã khoanh')).toBeInTheDocument()
})

it('không có ảnh layout thì không hiện', () => {
  const { container } = render(<RoomBoxes job={{ ...job, spec: { rooms: [] } } as unknown as jobs.VideoJob} onSaved={() => {}} />)
  expect(container).toBeEmptyDOMElement()
})
