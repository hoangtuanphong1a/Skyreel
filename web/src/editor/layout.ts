import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { useUi } from './uiStore'

/** Kiểu bố cục editor theo bề rộng màn hình (spec mục 10). */
export type LayoutMode = 'full' | 'narrow' | 'drawer' | 'small'

export function modeFor(width: number): LayoutMode {
  if (width >= 1440) return 'full'
  if (width >= 1280) return 'narrow'
  if (width >= 1024) return 'drawer'
  return 'small'
}

const SIDE = {
  full: { min: 240, max: 420, def: 312 },
  narrow: { min: 220, max: 320, def: 260 },
  drawer: { min: 260, max: 360, def: 312 },
  small: { min: 0, max: 0, def: 0 },
} as const

export const TOPBAR_H = 46
const TIMELINE_MIN = 150

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))

export interface Saved {
  left: number | null
  right: number | null
  timeline: number | null
  leftOpen: boolean
  rightOpen: boolean
}

export interface Resolved {
  mode: LayoutMode
  left: number
  right: number
  timeline: number
  leftOpen: boolean
  rightOpen: boolean
}

/** Tính kích thước thật từ kích thước người dùng đã kéo + màn hình hiện tại. */
export function resolveLayout(width: number, height: number, s: Saved): Resolved {
  const mode = modeFor(width)
  const side = SIDE[mode]
  const timelineMax = Math.max(TIMELINE_MIN, Math.round(height * 0.6))
  // Màn thấp (< 760px, ví dụ 1536x695): timeline chỉ chiếm ~40% chiều cao.
  const timelineDef = height < 760 ? Math.round(height * 0.4) : Math.min(352, Math.round(height * 0.44))
  return {
    mode,
    left: clamp(s.left ?? side.def, side.min, side.max),
    right: clamp(s.right ?? side.def, side.min, side.max),
    timeline: clamp(s.timeline ?? timelineDef, TIMELINE_MIN, timelineMax),
    // Ở chế độ ngăn kéo, bảng trái/phải nổi lên trên khi bật nên không chiếm cột.
    leftOpen: mode === 'drawer' ? false : s.leftOpen,
    rightOpen: mode === 'drawer' ? false : s.rightOpen,
  }
}

interface LayoutState extends Saved {
  set(p: Partial<Saved>): void
  reset(): void
}

const DEFAULTS: Saved = { left: null, right: null, timeline: null, leftOpen: true, rightOpen: true }

/** Mở một tab ở cột trái, kể cả khi cột đang ẩn hoặc đang là ngăn kéo ở màn hẹp. */
export function openSource(p: Parameters<ReturnType<typeof useUi.getState>['set']>[0]) {
  useLayout.setState({ leftOpen: true })
  useUi.getState().set({ ...p, drawer: modeFor(window.innerWidth) === 'drawer' ? 'left' : null })
}

/** Kích thước panel người dùng đã kéo, lưu localStorage. */
export const useLayout = create<LayoutState>()(
  persist(
    (set) => ({ ...DEFAULTS, set: (p) => set(p), reset: () => set({ ...DEFAULTS }) }),
    { name: 'skyreel.editor.layout', partialize: ({ left, right, timeline, leftOpen, rightOpen }) => ({ left, right, timeline, leftOpen, rightOpen }) },
  ),
)
