import { topRes } from './export/build'
import { MonitorPlay, SlidersHorizontal } from '@phosphor-icons/react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useT } from '../i18n'
import { aspectInfo, fitAspect } from '../lib/aspects'
import { cx } from '../lib/format'
import type { Aspect } from '../api/types'
import { useEditor } from './store'
import { useUi } from './uiStore'
import { useLayout, type Resolved } from './layout'
import { usePlan } from './ExportDialog'
import { Timeline } from './timeline/Timeline'
import { HudOverlay, Stage } from './preview/Stage'
import { Transport, ViewChips } from './preview/Transport'
import { SourcePanel } from './source/SourcePanel'
import { Inspector } from './inspector/Inspector'

/* ---------- khung chung ---------- */

export function Pane({ head, children, className, tall }: { head: ReactNode; children: ReactNode; className?: string; tall?: boolean }) {
  return (
    <section className={cx('flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden rounded-card border border-line bg-surface', className)}>
      <div className={cx('flex shrink-0 items-center gap-1 border-b border-line text-xs text-fg-2', tall ? 'h-12 px-1' : 'h-9 px-2')}>{head}</div>
      {children}
    </section>
  )
}

export function HeadTab({ on, icon, label, onClick }: { on?: boolean; icon: ReactNode; label: string; onClick?: () => void }) {
  const cls = cx('flex items-center gap-1.5 rounded-[5px] px-2 py-1', on ? 'bg-surface-3 text-fg' : 'hover:text-fg')
  return onClick
    ? <button type="button" role="tab" aria-selected={on} onClick={onClick} className={cls}>{icon}{label}</button>
    : <span className={cls}>{icon}{label}</span>
}

/* ---------- thanh kéo đổi kích thước ---------- */

function Divider({ dir, label, onDrag, onStart, value, step = 16 }: {
  dir: 'x' | 'y'; label: string; value: number
  onStart(): number; onDrag(start: number, delta: number): void; step?: number
}) {
  const start = useRef<{ p: number; v: number } | null>(null)
  return (
    <div
      role="separator"
      aria-orientation={dir === 'x' ? 'vertical' : 'horizontal'}
      aria-label={label}
      aria-valuenow={Math.round(value)}
      tabIndex={0}
      title={label}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId)
        start.current = { p: dir === 'x' ? e.clientX : e.clientY, v: onStart() }
      }}
      onPointerMove={(e) => {
        if (!start.current) return
        onDrag(start.current.v, (dir === 'x' ? e.clientX : e.clientY) - start.current.p)
      }}
      onPointerUp={() => { start.current = null }}
      onKeyDown={(e) => {
        const d = dir === 'x' ? (e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0) : (e.key === 'ArrowDown' ? 1 : e.key === 'ArrowUp' ? -1 : 0)
        if (!d) return
        e.preventDefault()
        onDrag(onStart(), d * step)
      }}
      className={cx(
        'group relative shrink-0 touch-none focus:outline-none',
        dir === 'x' ? 'w-1.5 cursor-col-resize' : 'h-1.5 cursor-row-resize',
      )}
    >
      <span className={cx(
        'absolute rounded-full bg-transparent transition-colors group-hover:bg-accent group-focus-visible:bg-accent',
        dir === 'x' ? 'inset-y-2 left-1/2 w-0.5 -translate-x-1/2' : 'inset-x-2 top-1/2 h-0.5 -translate-y-1/2',
      )} />
    </div>
  )
}

/* ---------- 4 bảng (nội dung thật làm ở Task 10-13) ---------- */

/** Theo dõi kích thước một phần tử. */
function useSize<T extends HTMLElement>() {
  const ref = useRef<T>(null)
  const [size, setSize] = useState({ width: 0, height: 0 })
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const ro = new ResizeObserver(([e]) => setSize({ width: e.contentRect.width, height: e.contentRect.height }))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  return [ref, size] as const
}

/** Khung video đúng tỉ lệ dự án, vừa vùng chứa. Nội dung phát thật làm ở Task 11. */
export function MonitorFrame({ aspect, children }: { aspect: Aspect; children?: ReactNode }) {
  const [ref, size] = useSize<HTMLDivElement>()
  const fit = fitAspect(aspect, Math.max(0, size.width - 24), Math.max(0, size.height - 24))
  return (
    <div ref={ref} className="contour-bg flex min-h-0 flex-1 items-center justify-center overflow-hidden">
      {size.width > 0 && (
        <div data-testid="monitor-frame" style={fit} className="relative overflow-hidden rounded-[4px] bg-[#05070b] shadow-[0_0_0_1px_var(--border)]">
          {children}
        </div>
      )}
    </div>
  )
}

export function MonitorPane() {
  const { t, tc } = useT()
  const project = useEditor((s) => s.project)
  const plan = usePlan()
  if (!project) return null
  const a = aspectInfo(project.aspect)
  return (
    <Pane head={<>
      <HeadTab on icon={<MonitorPlay size={14} />} label={t('editor.panel.monitor')} />
      <span className="flex-1" />
      <ViewChips />
      <span className="rounded-full border border-line px-2 py-0.5 text-[11px]">{tc(a.name)} {a.value}</span>
      {plan && <span className="rounded-full border border-line px-2 py-0.5 text-[11px]">{topRes(plan.resolutions)}</span>}
    </>}>
      <div className="relative flex min-h-0 flex-1 flex-col">
        <MonitorFrame aspect={project.aspect}><Stage editor /></MonitorFrame>
        <HudOverlay />
      </div>
      <Transport />
    </Pane>
  )
}

export function InspectorPane() {
  const { t } = useT()
  return (
    <Pane head={<HeadTab on icon={<SlidersHorizontal size={14} />} label={t('editor.panel.inspector')} />}>
      <Inspector />
    </Pane>
  )
}

export function TimelinePane() {
  const ready = useEditor((s) => !!s.project)
  return ready ? <Timeline /> : null
}

/* ---------- bố cục cả vùng làm việc ---------- */

export function Workspace({ layout }: { layout: Resolved }) {
  const { t } = useT()
  const set = useLayout((s) => s.set)
  const drawer = useUi((s) => s.drawer)
  const setUi = useUi((s) => s.set)
  const isDrawer = layout.mode === 'drawer'
  return (
    <>
      <div className="relative flex min-h-0 flex-1 px-1.5 pt-1.5">
        {layout.leftOpen && <>
          <div style={{ width: layout.left }} className="flex shrink-0 flex-col"><SourcePanel /></div>
          <Divider dir="x" label={t('editor.resize')} value={layout.left} onStart={() => layout.left} onDrag={(v, d) => set({ left: v + d })} />
        </>}
        <div className="flex min-w-0 flex-1 flex-col"><MonitorPane /></div>
        {layout.rightOpen && <>
          <Divider dir="x" label={t('editor.resize')} value={layout.right} onStart={() => layout.right} onDrag={(v, d) => set({ right: v - d })} />
          <div style={{ width: layout.right }} className="flex shrink-0 flex-col"><InspectorPane /></div>
        </>}

        {isDrawer && drawer && (
          <>
            <button type="button" aria-label={t('common.close')} className="absolute inset-0 z-20 cursor-default bg-[rgb(0_0_0/0.35)]" onClick={() => setUi({ drawer: null })} />
            <div style={{ width: layout.left }} className={cx('absolute inset-y-0 z-30 flex flex-col pt-1.5 shadow-[var(--shadow)]', drawer === 'left' ? 'left-1.5' : 'right-1.5')}>
              {drawer === 'left' ? <SourcePanel /> : <InspectorPane />}
            </div>
          </>
        )}
      </div>
      <Divider dir="y" label={t('editor.resize')} value={layout.timeline} onStart={() => layout.timeline} onDrag={(v, d) => set({ timeline: v - d })} />
      <div style={{ height: layout.timeline }} className="shrink-0 px-1.5 pb-1.5"><TimelinePane /></div>
    </>
  )
}
