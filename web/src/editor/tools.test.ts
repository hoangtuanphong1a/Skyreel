import type { PhotoScene, Project, TextItem, VideoScene } from '../api/types'
import { addSticker } from './source/actions'
import { useEditor } from './store'
import { pasteItems, splitAt, trimItem } from './timeline'
import { detachAudio, flipped, insertFreeze, joinOf, setTrans, targetOf, turned } from './tools'

const clip = (id: string, p: Partial<VideoScene> = {}): VideoScene => ({ id, kind: 'video', mediaId: 'm1', start: 0, duration: 4, in: 1, srcDur: 10, speed: 1, volume: 0.8, fit: 'contain', label: id, ...p })
const project = (scenes: VideoScene[]): Project => ({
  id: 'p', schemaVersion: 1, name: 'P', address: '', center: [106.7, 10.77], aspect: '9:16', scenes, overlays: [], texts: [], audio: [], landing: null, status: 'draft', createdAt: 0, updatedAt: 0,
})
const two = () => project([clip('a'), clip('b', { start: 4, trans: { kind: 'fade', duration: 0.6 } })])
const S = (id: string) => ({ track: 'scenes' as const, id })

it('công cụ tác động cảnh đang chọn, không chọn thì cảnh ở playhead', () => {
  expect(targetOf(two(), [{ track: 'scenes', id: 'a' }], 5)?.id).toBe('a')
  expect(targetOf(two(), [], 5)?.id).toBe('b')
})

it('dừng hình: cắt tại playhead, chèn 2 giây ảnh đứng yên giữ màu và khung', () => {
  const look = { preset: 'warm' as const, strength: 1, bright: 0, contrast: 0, sat: 0, warm: 0 }
  const { project: q, id } = insertFreeze(project([clip('a', { look })]), 'a', 'a9', 'Dừng', 1.5)
  expect(q.scenes.map((s) => [s.kind, s.start, s.duration])).toEqual([['video', 0, 1.5], ['photo', 1.5, 2], ['video', 3.5, 2.5]])
  expect(q.scenes[1]).toMatchObject({ id, assetId: 'a9', motion: 'still', look, fit: 'contain' } satisfies Partial<PhotoScene>)
})

it('dừng hình sát đầu cảnh thì chèn trước, sát cuối thì chèn sau', () => {
  const at = (t: number) => insertFreeze(two(), 'b', 'a9', 'Dừng', t).project.scenes.map((s) => s.kind[0]).join('')
  expect([at(4), at(7.95)]).toEqual(['vpv', 'vvp'])
})

it('tách tiếng: đoạn tiếng khớp cảnh, cảnh gốc im', () => {
  const p = two(), { project: q } = detachAudio(p, p.scenes[1] as VideoScene)
  expect((q.scenes[1] as VideoScene).volume).toBe(0)
  expect(q.audio).toMatchObject([{ track: 'voice', mediaId: 'm1', in: 1, start: 4, duration: 4, volume: 0.8 }])
})

it('chỗ nối: cảnh đầu lấy chỗ nối sau nó; áp dụng cho mọi chỗ nối bỏ qua cảnh đầu', () => {
  const p = two()
  expect([joinOf(p, p.scenes[0] as VideoScene), joinOf(p, p.scenes[1] as VideoScene), joinOf(project([clip('a')]), clip('a'))]).toEqual([1, 1, null])
  expect(setTrans(p, 'all', { kind: 'wipe', duration: 1 }).scenes.map((s) => (s as VideoScene).trans?.kind)).toEqual([undefined, 'wipe'])
  expect(setTrans(p, 1, undefined).scenes[1]).toMatchObject({ trans: undefined })
})

it('xoay 90 độ bốn lần về chỗ cũ, lật hai lần về chỗ cũ', () => {
  let p = turned(undefined)
  const seen = [p.rotate]
  for (let i = 0; i < 3; i++) { p = turned(p); seen.push(p.rotate) }
  expect(seen).toEqual([90, 180, -90, 0])
  expect(flipped(flipped(undefined, 'flipH'), 'flipH').flipH).toBe(false)
})

it('cảnh phát ngược: tách và cắt đúng phía của video gốc', () => {
  const p = project([clip('a', { reverse: true })])
  const parts = splitAt(p, S('a'), 1).scenes as VideoScene[]
  expect(parts.map((s) => [s.in, s.duration])).toEqual([[4, 1], [1, 3]])
  const cut = trimItem(p, S('a'), 'start', 1).scenes[0] as VideoScene
  expect([cut.in, cut.duration]).toEqual([1, 3])
})

it('tách cảnh thì chuyển cảnh chỉ còn ở nửa đầu', () => {
  expect(splitAt(two(), S('b'), 6).scenes.map((s) => (s as VideoScene).trans?.kind)).toEqual([undefined, 'fade', undefined])
})

it('dán nhiều mục giữ khoảng cách giữa chúng', () => {
  const t = (id: string, start: number): TextItem => ({ id, kind: 'title', text: id, start, duration: 1, anchor: { type: 'screen', x: 0.5, y: 0.5 }, color: '#00b4d8', style: 'bare', enter: 'pop' })
  const p = two(), { project: q, refs } = pasteItems(p, [{ track: 'texts', item: t('x', 1) }, { track: 'texts', item: t('y', 2.5) }], 4)
  expect(q.texts.map((x) => x.start)).toEqual([4, 5.5])
  expect(refs).toHaveLength(2)
  expect(new Set([...q.texts.map((x) => x.id), 'x', 'y']).size).toBe(4)
})

it('chép rồi dán trong editor hoàn tác được bằng một bước', () => {
  const ed = useEditor.getState
  useEditor.setState({ project: two(), selection: [], clipboard: [] })
  ed().select([S('a')]); ed().copySelected(); ed().setPlayhead(8); ed().paste()
  expect(ed().project!.scenes).toHaveLength(3)
  ed().undo()
  expect(ed().project!.scenes).toHaveLength(2)
})

it('nhãn dán đặt tại playhead, dạng biểu tượng hoặc ảnh', () => {
  const p = addSticker(two(), { text: '🔥' }, 2).project
  expect(p.texts[0]).toMatchObject({ kind: 'sticker', text: '🔥', start: 2 })
  expect(addSticker(p, { assetId: 'a1' }, 3).project.texts[1]).toMatchObject({ kind: 'sticker', text: '', assetId: 'a1' })
})
