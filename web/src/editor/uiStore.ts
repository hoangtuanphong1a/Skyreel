import { create } from 'zustand'
import type { CameraKey } from '../api/types'

export type LaneId = 't1' | 'v2' | 'v1' | 'a1' | 'a2'
export interface LaneState { hidden: boolean; locked: boolean; muted: boolean }

export type SourceTab = 'map' | 'videos' | 'photos' | 'cards' | 'stickers' | 'effects' | 'audio'

/** Trạng thái giao diện editor không cần undo. */
interface UiState {
  sourceTab: SourceTab
  drawing: boolean
  routePicking: boolean
  amenitiesOpen: boolean
  /** camera người dùng kéo tay khi dừng phát (chưa thành keyframe) */
  liveCam: CameraKey | null
  exportOpen: boolean
  /** xem thử toàn màn hình */
  fullPreview: boolean
  shortcutsOpen: boolean
  /** tắt tiếng khi xem trước; không ảnh hưởng bản xuất */
  silent: boolean
  drawer: 'left' | 'right' | null
  /** giá trị đang kéo dở (thanh trượt, kéo hình), chỉ để xem trước; thả tay mới ghi vào dự án */
  draft: { track: 'scenes' | 'texts'; id: string; patch: object } | null
  /** ẩn/khoá/tắt tiếng từng track timeline */
  lanes: Record<LaneId, LaneState>
  setLane(id: LaneId, p: Partial<LaneState>): void
  set(p: Partial<Omit<UiState, 'set'>>): void
}

const LANE0: LaneState = { hidden: false, locked: false, muted: false }

export const useUi = create<UiState>()((set) => ({
  sourceTab: 'map', drawing: false, routePicking: false, amenitiesOpen: false, liveCam: null, exportOpen: false, fullPreview: false, shortcutsOpen: false, silent: false, drawer: null, draft: null,
  lanes: { t1: LANE0, v2: LANE0, v1: LANE0, a1: LANE0, a2: LANE0 },
  setLane: (id, p) => set((s) => ({ lanes: { ...s.lanes, [id]: { ...s.lanes[id], ...p } } })),
  set: (p) => set(p),
}))
