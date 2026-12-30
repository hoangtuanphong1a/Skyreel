import { handleKey, type ShortcutApi } from './shortcuts'

const mk = (): ShortcutApi => ({ togglePlay: vi.fn(), splitSelected: vi.fn(), removeSelected: vi.fn(), undo: vi.fn(), redo: vi.fn(), duplicateSelected: vi.fn(), copySelected: vi.fn(), paste: vi.fn(), zoomIn: vi.fn(), zoomOut: vi.fn(), keyframe: vi.fn(), step: vi.fn() })
const key = (key: string, o: KeyboardEventInit = {}, target?: EventTarget) => {
  const e = new KeyboardEvent('keydown', { key, ...o })
  if (target) Object.defineProperty(e, 'target', { value: target })
  return e
}

it('phím tắt chính', () => {
  const a = mk()
  handleKey(key(' '), a); expect(a.togglePlay).toHaveBeenCalled()
  handleKey(key('s'), a); expect(a.splitSelected).toHaveBeenCalled()
  handleKey(key('z', { ctrlKey: true }), a); expect(a.undo).toHaveBeenCalled()
  handleKey(key('Z', { ctrlKey: true, shiftKey: true }), a); expect(a.redo).toHaveBeenCalled()
  handleKey(key('d', { ctrlKey: true }), a); expect(a.duplicateSelected).toHaveBeenCalled()
  handleKey(key('k'), a); expect(a.keyframe).toHaveBeenCalled()
})

it('bỏ qua khi đang gõ trong ô nhập', () => {
  const a = mk()
  const input = document.createElement('input')
  expect(handleKey(key('Delete', {}, input), a)).toBe(false)
  expect(a.removeSelected).not.toHaveBeenCalled()
  handleKey(key(' ', {}, input), a)
  expect(a.togglePlay).not.toHaveBeenCalled()
})
