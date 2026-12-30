import { Desktop, WarningCircle, X } from '@phosphor-icons/react'
import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router'
import { mediaIdsOf, openMedia } from '../api/media'
import { useTheme } from '../app/useTheme'
import { useT, type Key } from '../i18n'
import { Button } from '../ui/Button'
import { Dialog } from '../ui/Dialog'
import { EmptyState } from '../ui/EmptyState'
import { Logo } from '../ui/Logo'
import { Skeleton } from '../ui/Skeleton'
import { ExportDialog } from './ExportDialog'
import { resolveLayout, useLayout } from './layout'
import { MonitorFrame, Workspace } from './Panels'
import { Stage } from './preview/Stage'
import { Transport } from './preview/Transport'
import { setKeyframeHere, usePlayback } from './preview/usePlayback'
import { projectDuration } from './timeline'
import { handleKey } from './shortcuts'
import { useEditor } from './store'
import { TopBar } from './TopBar'
import { useUi } from './uiStore'

const FPS = 30

/** "Không mở được dự án: không tìm thấy" → "Không tìm thấy." (đã dịch) */
function errorHint(msg: string, tc: (s: string) => string): string | null {
  const reason = msg.split(': ')[1]
  if (!reason) return null
  const r = tc(reason)
  return r.charAt(0).toUpperCase() + r.slice(1) + '.'
}

function useViewport() {
  const read = () => ({ width: window.innerWidth, height: window.innerHeight })
  const [v, setV] = useState(read)
  useEffect(() => {
    const on = () => setV(read())
    window.addEventListener('resize', on)
    return () => window.removeEventListener('resize', on)
  }, [])
  return v
}

/** Phím tắt toàn editor (bỏ qua khi đang gõ trong ô nhập). */
function useShortcuts(enabled: boolean) {
  useEffect(() => {
    if (!enabled) return
    const onKey = (e: KeyboardEvent) => {
      const ed = useEditor.getState()
      const ui = useUi.getState()
      if (ui.exportOpen || ui.shortcutsOpen || ui.drawing) return
      if (ui.fullPreview && e.key === 'Escape') { ui.set({ fullPreview: false }); return }
      const done = handleKey(e, {
        togglePlay: ed.togglePlay,
        splitSelected: ed.splitSelected,
        removeSelected: ed.removeSelected,
        undo: ed.undo,
        redo: ed.redo,
        duplicateSelected: ed.duplicateSelected,
        copySelected: ed.copySelected,
        paste: ed.paste,
        zoomIn: () => ed.setZoom(ed.zoom * 1.25),
        zoomOut: () => ed.setZoom(ed.zoom / 1.25),
        keyframe: () => { setKeyframeHere() },
        jump: (to) => { ed.setPlaying(false); ed.setPlayhead(to === 'start' ? 0 : projectDuration(ed.project!)) },
        step: (dir) => ed.setPlayhead(ed.playhead + dir / FPS),
      })
      if (done) e.preventDefault()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [enabled])
}

function Centered({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-[100dvh] flex-col bg-bg text-fg">
      <header className="flex h-[46px] items-center border-b border-line bg-surface px-3">
        <Link to="/du-an" className="rounded-ctl"><Logo /></Link>
      </header>
      <main className="flex flex-1 items-center justify-center p-6">{children}</main>
    </div>
  )
}

const SHORTCUTS: [string, Key][] = [
  ['Space', 'editor.keys.play'],
  ['← / →', 'editor.keys.step'],
  ['S', 'editor.keys.split'],
  ['K', 'editor.keys.kf'],
  ['Delete', 'editor.keys.delete'],
  ['Ctrl+Z', 'editor.keys.undo'],
  ['Ctrl+Shift+Z', 'editor.keys.redo'],
  ['Ctrl+D', 'editor.keys.dup'],
  ['Ctrl+C / Ctrl+V', 'editor.keys.copy'],
  ['+ / -', 'editor.keys.zoom'],
]

function ShortcutsDialog() {
  const { t } = useT()
  const open = useUi((s) => s.shortcutsOpen)
  const set = useUi((s) => s.set)
  return (
    <Dialog open={open} onClose={() => set({ shortcutsOpen: false })} title={t('editor.m.shortcuts')} width="sm">
      <dl className="grid grid-cols-[1fr_auto] gap-x-6 gap-y-2">
        {SHORTCUTS.map(([k, label]) => (
          <div key={k} className="contents">
            <dt className="text-fg-2">{t(label)}</dt>
            <dd><kbd className="rounded-[4px] border border-line bg-surface-2 px-1.5 py-0.5 font-mono text-xs text-fg">{k}</kbd></dd>
          </div>
        ))}
      </dl>
    </Dialog>
  )
}

function FullPreview() {
  const { t } = useT()
  const open = useUi((s) => s.fullPreview)
  const set = useUi((s) => s.set)
  const aspect = useEditor((s) => s.project?.aspect)
  // Mở là phát ngay; đóng thì dừng.
  useEffect(() => {
    const ed = useEditor.getState()
    if (open) { if (!ed.playing) ed.togglePlay() } else ed.setPlaying(false)
  }, [open])
  if (!open || !aspect) return null
  return (
    <div role="dialog" aria-modal="true" aria-label={t('editor.preview')} className="fixed inset-0 z-50 flex flex-col bg-[#05070b]">
      <div className="flex justify-end p-3">
        <Button variant="subtle" size="sm" icon aria-label={t('editor.previewClose')} onClick={() => set({ fullPreview: false })}><X size={18} /></Button>
      </div>
      <MonitorFrame aspect={aspect}><Stage editor={false} /></MonitorFrame>
      <div className="mx-auto w-full max-w-xl"><Transport /></div>
    </div>
  )
}

export default function EditorPage() {
  useTheme('editor')
  const { t, tc } = useT()
  const { id = '' } = useParams()
  const { width, height } = useViewport()
  const saved = useLayout()
  const layout = resolveLayout(width, height, saved)
  const project = useEditor((s) => s.project)
  const loading = useEditor((s) => s.loading)
  const loadError = useEditor((s) => s.loadError)

  useEffect(() => {
    useEditor.getState().load(id)
    return () => {
      useEditor.getState().reset()
      useUi.getState().set({ exportOpen: false, fullPreview: false, shortcutsOpen: false, drawer: null, draft: null })
    }
  }, [id])

  // Mở sẵn video, nhạc của dự án; dự án không có bản đồ thì vào thẳng tab Video.
  const loadedId = project?.id
  const media = project ? mediaIdsOf(project).join() : ''
  useEffect(() => { if (media) media.split(',').forEach((m) => void openMedia(m)) }, [media])
  useEffect(() => {
    const p = useEditor.getState().project
    if (loadedId && p) useUi.getState().set({ sourceTab: p.scenes.some((s) => s.kind === 'map') ? 'map' : 'videos' })
  }, [loadedId])

  // Rời chế độ ngăn kéo thì đóng ngăn đang mở.
  useEffect(() => {
    if (layout.mode !== 'drawer') useUi.getState().set({ drawer: null })
  }, [layout.mode])

  useShortcuts(!!project && layout.mode !== 'small')
  usePlayback()

  if (layout.mode === 'small') {
    return (
      <Centered>
        <EmptyState
          className="w-full max-w-md"
          icon={<Desktop size={22} />}
          title={t('editor.small.title')}
          hint={t('editor.small.body')}
          action={<Link to="/du-an"><Button>{t('editor.backToProjects')}</Button></Link>}
        />
      </Centered>
    )
  }

  if (loadError) {
    return (
      <Centered>
        <EmptyState
          className="w-full max-w-md"
          icon={<WarningCircle size={22} />}
          title={t('editor.error.title')}
          hint={errorHint(loadError, tc) ?? t('editor.error.body')}
          action={<Link to="/du-an"><Button>{t('editor.error.back')}</Button></Link>}
        />
      </Centered>
    )
  }

  if (loading || !project) {
    return (
      <div aria-busy="true" aria-label={t('editor.loading')} className="flex h-[100dvh] flex-col gap-1.5 bg-bg px-1.5 pb-1.5">
        <div className="-mx-1.5 h-[46px] shrink-0 border-b border-line bg-surface" />
        <div className="flex min-h-0 flex-1 gap-1.5">
          {layout.leftOpen && <div style={{ width: layout.left }}><Skeleton className="h-full" /></div>}
          <Skeleton className="h-full flex-1" />
          {layout.rightOpen && <div style={{ width: layout.right }}><Skeleton className="h-full" /></div>}
        </div>
        <div style={{ height: layout.timeline }}><Skeleton className="h-full" /></div>
      </div>
    )
  }

  return (
    <div className="flex h-[100dvh] flex-col overflow-hidden bg-bg text-fg">
      <TopBar layout={layout} />
      <Workspace layout={layout} />
      <ExportDialog />
      <ShortcutsDialog />
      <FullPreview />
    </div>
  )
}
