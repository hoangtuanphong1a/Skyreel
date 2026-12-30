import {
  ArrowClockwise, ArrowCounterClockwise, CaretRight, CircleNotch, CloudCheck, Export, GlobeHemisphereEast,
  HouseLine, PlayCircle, SidebarSimple, WarningCircle,
} from '@phosphor-icons/react'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { useT, type Key } from '../i18n'
import { cx } from '../lib/format'
import { Button } from '../ui/Button'
import { Logo } from '../ui/Logo'
import { Menu, type MenuItem } from '../ui/Menu'
import { Tooltip } from '../ui/Tooltip'
import { useLayout, type Resolved } from './layout'
import { useEditor } from './store'
import { chapters } from './timeline'
import { useSceneTools } from './tools'
import { useUi } from './uiStore'

function ProjectName() {
  const { t } = useT()
  const name = useEditor((s) => s.project?.name ?? '')
  const apply = useEditor((s) => s.apply)
  const [draft, setDraft] = useState<string | null>(null)
  const commit = () => {
    const v = draft?.trim()
    if (v && v !== name) apply((p) => ({ ...p, name: v }), 'Đổi tên')
    setDraft(null)
  }
  if (draft !== null) {
    return (
      <input
        autoFocus
        aria-label={t('editor.rename')}
        value={draft}
        maxLength={80}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === 'Enter') commit()
          if (e.key === 'Escape') setDraft(null)
        }}
        className="h-6 w-48 rounded-[5px] border border-accent bg-bg px-1.5 text-[13px] font-medium text-fg outline-none"
      />
    )
  }
  return (
    <button type="button" title={t('editor.rename')} onClick={() => setDraft(name)}
      className="max-w-56 truncate rounded-[5px] px-1.5 py-0.5 text-[13px] font-medium text-fg hover:bg-surface-2">
      {name}
    </button>
  )
}

function FlightBar() {
  const { t, num } = useT()
  const project = useEditor((s) => s.project)
  if (!project) return null
  const ch = chapters(project)
  const len = (r: [number, number]) => `${num(r[1] - r[0], 1)}s`
  return (
    <div aria-label={t('editor.flight')} className="flex h-8 min-w-0 items-center gap-2.5 rounded-full border border-line bg-bg pl-1.5 pr-3 text-xs text-fg-2">
      <ProjectName />
      {ch.sky && <span className="flex shrink-0 items-center gap-1.5"><GlobeHemisphereEast size={14} className="text-accent" />{t('editor.sky')} {len(ch.sky)}</span>}
      {ch.sky && ch.home && <CaretRight size={11} className="shrink-0" />}
      {ch.home && <span className="flex shrink-0 items-center gap-1.5"><HouseLine size={14} className="text-accent" />{t('editor.home')} {len(ch.home)}</span>}
    </div>
  )
}

function SaveState() {
  const { t } = useT()
  const s = useEditor((st) => st.saveState)
  const map = {
    saved: { Icon: CloudCheck, label: t('editor.saved'), cls: 'text-fg-3' },
    saving: { Icon: CircleNotch, label: t('editor.saving'), cls: 'text-fg-2 [&_svg]:animate-spin' },
    error: { Icon: WarningCircle, label: t('editor.saveError'), cls: 'text-danger' },
  }[s]
  return (
    <span role="status" className={cx('hidden items-center gap-1.5 text-xs xl:flex', map.cls)}>
      <map.Icon size={15} />{map.label}
    </span>
  )
}

function IconBtn({ label, onClick, disabled, pressed, children }: { label: string; onClick(): void; disabled?: boolean; pressed?: boolean; children: React.ReactNode }) {
  return (
    <Tooltip label={label} side="bottom">
      <button type="button" aria-label={label} aria-pressed={pressed} disabled={disabled} onClick={onClick}
        className={cx('grid h-7 w-7 place-items-center rounded-ctl text-fg-2 hover:bg-surface-2 hover:text-fg disabled:pointer-events-none disabled:opacity-35',
          pressed && 'bg-accent-soft text-accent')}>
        {children}
      </button>
    </Tooltip>
  )
}

function MenuBar() {
  const { t } = useT()
  const nav = useNavigate()
  const ed = useEditor()
  const setUi = useUi((s) => s.set)
  const tools = useSceneTools()
  const resetLayout = useLayout((s) => s.reset)
  const noSel = !ed.selection.length
  const menus: [Key, MenuItem[]][] = [
    ['editor.menu.file', [
      { label: t('editor.exportDlg.title'), onSelect: () => setUi({ exportOpen: true }) },
      { label: t('editor.backToProjects'), onSelect: () => nav('/du-an') },
    ]],
    ['editor.menu.edit', [
      { label: t('editor.undo'), onSelect: ed.undo, disabled: !ed.past.length },
      { label: t('editor.redo'), onSelect: ed.redo, disabled: !ed.future.length },
    ]],
    ['editor.menu.scene', [
      { label: t('editor.m.split'), onSelect: ed.splitSelected, disabled: noSel && !ed.project?.scenes.length },
      ...tools.map((x): MenuItem => ({ label: x.label, onSelect: x.run, disabled: x.disabled })),
      { label: t('editor.m.delete'), onSelect: ed.removeSelected, disabled: noSel, danger: true },
    ]],
    ['editor.menu.view', [
      { label: t('editor.m.hud'), onSelect: () => ed.toggle('hud') },
      { label: t('editor.m.safe'), onSelect: () => ed.toggle('safeArea') },
      { label: t('editor.m.snap'), onSelect: () => ed.toggle('snapping') },
      { label: t('editor.m.zoomIn'), onSelect: () => ed.setZoom(ed.zoom * 1.25) },
      { label: t('editor.m.zoomOut'), onSelect: () => ed.setZoom(ed.zoom / 1.25) },
      { label: t('editor.resetLayout'), onSelect: resetLayout },
    ]],
    ['editor.menu.help', [
      { label: t('editor.m.shortcuts'), onSelect: () => setUi({ shortcutsOpen: true }) },
    ]],
  ]
  return (
    <nav aria-label={t('editor.menuBar')} className="flex items-center gap-0.5 text-[13px] text-fg-2">
      {menus.map(([k, items]) => (
        <Menu key={k} align="left" label={t(k)} items={items} trigger={({ open, toggle }) => (
          <button type="button" aria-haspopup="menu" aria-expanded={open} onClick={toggle}
            className={cx('rounded-[5px] px-2 py-1 hover:bg-surface-2 hover:text-fg', open && 'bg-surface-2 text-fg')}>
            {t(k)}
          </button>
        )} />
      ))}
    </nav>
  )
}

export function TopBar({ layout }: { layout: Resolved }) {
  const { t } = useT()
  const undo = useEditor((s) => s.undo)
  const redo = useEditor((s) => s.redo)
  const canUndo = useEditor((s) => s.past.length > 0)
  const canRedo = useEditor((s) => s.future.length > 0)
  const setUi = useUi((s) => s.set)
  const drawer = useUi((s) => s.drawer)
  const setLayout = useLayout((s) => s.set)
  const isDrawer = layout.mode === 'drawer'
  const leftOn = isDrawer ? drawer === 'left' : layout.leftOpen
  const rightOn = isDrawer ? drawer === 'right' : layout.rightOpen
  const toggle = (side: 'left' | 'right') => {
    if (isDrawer) setUi({ drawer: drawer === side ? null : side })
    else setLayout(side === 'left' ? { leftOpen: !layout.leftOpen } : { rightOpen: !layout.rightOpen })
  }

  return (
    <header className="relative flex h-[46px] shrink-0 items-center gap-3 border-b border-line bg-surface px-3">
      <Link to="/du-an" aria-label={t('editor.backToProjects')} title={t('editor.backToProjects')} className="shrink-0 rounded-ctl">
        <Logo />
      </Link>
      <MenuBar />
      <div className="flex min-w-0 flex-1 justify-center">
        <FlightBar />
      </div>
      <div className="flex shrink-0 items-center gap-1">
        <SaveState />
        <span className="mx-1 hidden h-4 w-px bg-line xl:block" />
        <IconBtn label={t('editor.toggleLeft')} pressed={leftOn} onClick={() => toggle('left')}><SidebarSimple size={16} /></IconBtn>
        <IconBtn label={t('editor.toggleRight')} pressed={rightOn} onClick={() => toggle('right')}><SidebarSimple size={16} className="-scale-x-100" /></IconBtn>
        <IconBtn label={`${t('editor.undo')} (Ctrl+Z)`} disabled={!canUndo} onClick={undo}><ArrowCounterClockwise size={16} /></IconBtn>
        <IconBtn label={`${t('editor.redo')} (Ctrl+Shift+Z)`} disabled={!canRedo} onClick={redo}><ArrowClockwise size={16} /></IconBtn>
        <Button variant="ghost" size="sm" className="ml-1 h-[30px]" onClick={() => setUi({ fullPreview: true })}>
          <PlayCircle size={16} />{t('editor.preview')}
        </Button>
        <Button size="sm" className="h-[30px] font-semibold" onClick={() => setUi({ exportOpen: true })}>
          <Export size={15} weight="bold" />{t('editor.export')}
        </Button>
      </div>
    </header>
  )
}
