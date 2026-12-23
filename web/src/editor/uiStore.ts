import { create } from 'zustand'
import type { CameraKey } from '../api/types'

export type SourceTab = 'map' | 'photos' | 'cards' | 'audio'

/** Trạng thái giao diện editor không cần undo. */
interface UiState {
  sourceTab: SourceTab
  drawing: boolean
  routePicking: boolean
  amenitiesOpen: boolean
  /** camera người dùng kéo tay khi dừng phát (chưa thành keyframe) */
  liveCam: CameraKey | null
  exportOpen: boolean
  drawer: 'left' | 'right' | null
  set(p: Partial<Omit<UiState, 'set'>>): void
}

export const useUi = create<UiState>()((set) => ({
  sourceTab: 'map', drawing: false, routePicking: false, amenitiesOpen: false, liveCam: null, exportOpen: false, drawer: null,
  set: (p) => set(p),
}))
