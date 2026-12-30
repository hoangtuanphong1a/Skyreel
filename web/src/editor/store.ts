import { create } from 'zustand'
import { getProject, saveProject } from '../api/projects'
import type { CameraKey, Project } from '../api/types'
import { duplicateItem, findItem, itemsOf, normalize, pasteItems, projectDuration, removeItems, sceneAt, splitAt, type ItemRef } from './timeline'

const HISTORY = 100
const AUTOSAVE_MS = 800

interface EditorState {
  project: Project | null
  past: Project[]
  future: Project[]
  lastLabel: string
  selection: ItemRef[]
  clipboard: { track: ItemRef['track']; item: ReturnType<typeof itemsOf>[number] }[]
  landingSelected: boolean
  playhead: number
  playing: boolean
  /** px mỗi giây */
  zoom: number
  hud: boolean
  safeArea: boolean
  snapping: boolean
  saveState: 'saved' | 'saving' | 'error'
  loadError: string | null
  loading: boolean

  reset(): void
  load(id: string): Promise<void>
  apply(fn: (p: Project) => Project, label: string): void
  undo(): void
  redo(): void
  canUndo(): boolean
  canRedo(): boolean
  select(refs: ItemRef[], additive?: boolean): void
  selectLanding(): void
  clearSelection(): void
  setPlayhead(t: number): void
  togglePlay(): void
  setPlaying(v: boolean): void
  setZoom(z: number): void
  toggle(key: 'hud' | 'safeArea' | 'snapping'): void
  setKey(sceneId: string, key: CameraKey): void
  removeKey(sceneId: string, t: number): void
  updateItem(ref: ItemRef, patch: Record<string, unknown>, label?: string): void
  removeSelected(): void
  duplicateSelected(): void
  copySelected(): void
  /** dán vào chỗ playhead */
  paste(): void
  /** Cắt tại playhead: thứ đang chọn, playhead không nằm trên thứ đang chọn thì cắt cảnh ở playhead. */
  splitSelected(): void
  /** Đặt ảnh bìa nếu dự án chưa có; không tính là một bước hoàn tác. */
  setCover(url: string): void
}

let saveTimer: ReturnType<typeof setTimeout> | null = null

const initial = {
  project: null, past: [], future: [], lastLabel: '', selection: [], clipboard: [] as EditorState['clipboard'], landingSelected: false, playhead: 0, playing: false,
  zoom: 80, hud: true, safeArea: false, snapping: true, saveState: 'saved' as const, loadError: null, loading: false,
}

export const useEditor = create<EditorState>()((set, get) => {
  const scheduleSave = () => {
    if (saveTimer) clearTimeout(saveTimer)
    set({ saveState: 'saving' })
    saveTimer = setTimeout(async () => {
      const p = get().project
      if (!p) return
      try {
        await saveProject(p)
        if (get().project === p) set({ saveState: 'saved' })
      } catch {
        set({ saveState: 'error' })
      }
    }, AUTOSAVE_MS)
  }

  const pruneSelection = (p: Project) => get().selection.filter((r) => findItem(p, r))

  return {
    ...initial,

    reset() {
      // rời trang ngay sau khi sửa: lưu nốt thay vì bỏ lần lưu đang chờ
      if (saveTimer) clearTimeout(saveTimer)
      const { project, saveState } = get()
      if (project && saveState === 'saving') void saveProject(project).catch(() => {})
      set({ ...initial })
    },

    async load(id) {
      set({ ...initial, loading: true })
      try {
        const p = await getProject(id)
        set({ project: p, loading: false })
      } catch (e) {
        const msg = e instanceof Error && e.message.startsWith('Không mở được dự án') ? e.message : 'Không mở được dự án'
        set({ loadError: msg, loading: false, project: null })
      }
    },

    apply(fn, label) {
      const cur = get().project
      if (!cur) return
      const next = fn(cur)
      if (next === cur) return
      const past = [...get().past, cur].slice(-HISTORY)
      const dur = projectDuration(next)
      set({ project: next, past, future: [], lastLabel: label, selection: pruneSelection(next), playhead: Math.min(get().playhead, dur) })
      scheduleSave()
    },

    undo() {
      const { past, project, future } = get()
      if (!past.length || !project) return
      const prev = past[past.length - 1]
      set({ project: prev, past: past.slice(0, -1), future: [project, ...future], selection: pruneSelection(prev) })
      scheduleSave()
    },

    redo() {
      const { past, project, future } = get()
      if (!future.length || !project) return
      const next = future[0]
      set({ project: next, past: [...past, project], future: future.slice(1), selection: pruneSelection(next) })
      scheduleSave()
    },

    canUndo: () => get().past.length > 0,
    canRedo: () => get().future.length > 0,

    select(refs, additive) {
      const cur = additive ? get().selection : []
      const merged = [...cur]
      for (const r of refs) {
        const i = merged.findIndex((m) => m.id === r.id && m.track === r.track)
        if (i >= 0 && additive) merged.splice(i, 1)
        else if (i < 0) merged.push(r)
      }
      set({ selection: merged, landingSelected: false })
    },
    selectLanding: () => set({ selection: [], landingSelected: true }),
    clearSelection: () => set({ selection: [], landingSelected: false }),

    setPlayhead(t) {
      const p = get().project
      const dur = p ? projectDuration(p) : 0
      set({ playhead: Math.min(Math.max(0, t), dur) })
    },
    togglePlay() {
      const { playing, playhead, project } = get()
      if (!playing && project && playhead >= projectDuration(project) - 1e-3) set({ playhead: 0 })
      set({ playing: !playing })
    },
    setPlaying: (v) => set({ playing: v }),
    setZoom: (z) => set({ zoom: Math.min(400, Math.max(20, z)) }),
    toggle: (key) => set({ [key]: !get()[key] } as Partial<EditorState>),

    setKey(sceneId, key) {
      get().apply((p) => ({
        ...p,
        scenes: p.scenes.map((s) => {
          if (s.id !== sceneId || s.kind !== 'map') return s
          const t = Math.min(Math.max(0, key.t), s.duration)
          const keys = s.keys.filter((k) => Math.abs(k.t - t) > 0.05)
          return { ...s, keys: [...keys, { ...key, t }].sort((a, b) => a.t - b.t) }
        }),
      }), 'Đặt keyframe')
    },

    removeKey(sceneId, t) {
      get().apply((p) => ({
        ...p,
        scenes: p.scenes.map((s) => (s.id === sceneId && s.kind === 'map' && s.keys.length > 1 ? { ...s, keys: s.keys.filter((k) => Math.abs(k.t - t) > 0.05) } : s)),
      }), 'Xoá keyframe')
    },

    updateItem(ref, patch, label = 'Sửa thuộc tính') {
      get().apply((p) => {
        const list = (p[ref.track] as { id: string }[]).map((i) => (i.id === ref.id ? { ...i, ...patch } : i))
        const next = { ...p, [ref.track]: list } as Project
        return ref.track === 'scenes' ? normalize(next) : next
      }, label)
    },

    removeSelected() {
      const sel = get().selection
      if (sel.length) get().apply((p) => removeItems(p, sel), 'Xoá')
    },
    duplicateSelected() {
      const sel = get().selection
      if (sel.length) get().apply((p) => sel.reduce((acc, r) => duplicateItem(acc, r), p), 'Nhân bản')
    },
    copySelected() {
      const { selection, project } = get()
      const list = selection.flatMap((r) => { const item = project && findItem(project, r); return item ? [{ track: r.track, item }] : [] })
      if (list.length) set({ clipboard: list.sort((a, b) => a.item.start - b.item.start) })
    },
    paste() {
      const { clipboard, playhead } = get()
      if (!clipboard.length) return
      let refs: ItemRef[] = []
      get().apply((p) => { const r = pasteItems(p, clipboard, playhead); refs = r.refs; return r.project }, 'Dán')
      get().select(refs)
    },
    splitSelected() {
      const { selection, playhead, project } = get()
      const at = project && sceneAt(project, playhead)
      const hit = selection.filter((r) => { const i = project && findItem(project, r); return i && playhead > i.start && playhead < i.start + i.duration })
      const refs: ItemRef[] = hit.length ? hit : at ? [{ track: 'scenes', id: at.id }] : []
      if (refs.length) get().apply((p) => refs.reduce((acc, r) => splitAt(acc, r, playhead), p), 'Cắt clip')
    },
    setCover(url) {
      const p = get().project
      if (!p || p.cover || p.coverAssetId) return
      set({ project: { ...p, cover: url } })
      scheduleSave()
    },
  }
})
