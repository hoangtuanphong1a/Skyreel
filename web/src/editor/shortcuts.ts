export interface ShortcutApi {
  togglePlay(): void
  splitSelected(): void
  removeSelected(): void
  undo(): void
  redo(): void
  duplicateSelected(): void
  copySelected(): void
  paste(): void
  zoomIn(): void
  zoomOut(): void
  keyframe(): void
  step(dir: -1 | 1): void
  jump?(to: 'start' | 'end'): void
}

const typing = (el: EventTarget | null) => {
  const h = el as HTMLElement | null
  if (!h || !h.tagName) return false
  return ['INPUT', 'TEXTAREA'].includes(h.tagName) || h.isContentEditable
}

/** Trả true nếu đã xử lý phím. */
export function handleKey(e: KeyboardEvent, api: ShortcutApi): boolean {
  if (typing(e.target)) return false
  const mod = e.ctrlKey || e.metaKey
  const k = e.key.toLowerCase()
  if (mod && k === 'z') { e.shiftKey ? api.redo() : api.undo(); return true }
  if (mod && k === 'y') { api.redo(); return true }
  if (mod && k === 'd') { api.duplicateSelected(); return true }
  if (mod && k === 'c') { api.copySelected(); return true }
  if (mod && k === 'v') { api.paste(); return true }
  if (mod) return false
  if (e.key === ' ') { api.togglePlay(); return true }
  if (k === 's') { api.splitSelected(); return true }
  if (k === 'k') { api.keyframe(); return true }
  if (e.key === 'Delete' || e.key === 'Backspace') { api.removeSelected(); return true }
  if (e.key === '+' || e.key === '=') { api.zoomIn(); return true }
  if (e.key === '-') { api.zoomOut(); return true }
  if (e.key === 'Home' && api.jump) { api.jump('start'); return true }
  if (e.key === 'End' && api.jump) { api.jump('end'); return true }
  if (e.key === 'ArrowLeft') { api.step(-1); return true }
  if (e.key === 'ArrowRight') { api.step(1); return true }
  return false
}
