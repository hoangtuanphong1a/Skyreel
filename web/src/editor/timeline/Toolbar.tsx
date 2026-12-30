import { CurrencyCircleDollar, Cursor, Magnet, MagnifyingGlassMinus, MagnifyingGlassPlus, Path, Polygon, Scissors, Smiley, Sparkle, Storefront, TextT, Trash } from '@phosphor-icons/react'
import type { ReactNode } from 'react'
import { uid } from '../../api/db'
import type { TextItem } from '../../api/types'
import { useT } from '../../i18n'
import { cx } from '../../lib/format'
import { Tooltip } from '../../ui/Tooltip'
import { useEditor } from '../store'
import { openSource } from '../layout'
import { addCard } from '../source/actions'
import { projectDuration } from '../timeline'
import { useSceneTools } from '../tools'

const ZMIN = 20
const ZMAX = 400

function Tool({ label, pressed, disabled, onClick, children }: { label: string; pressed?: boolean; disabled?: boolean; onClick(): void; children: ReactNode }) {
  return (
    <Tooltip label={label}>
      <button type="button" aria-label={label} aria-pressed={pressed} disabled={disabled} onClick={onClick}
        className={cx('grid h-7 w-7 place-items-center rounded-ctl text-fg-2 hover:bg-surface-2 hover:text-fg disabled:pointer-events-none disabled:opacity-35', pressed && 'bg-accent-soft text-accent')}>
        {children}
      </button>
    </Tooltip>
  )
}

function Quick({ icon, label, onClick }: { icon: ReactNode; label: string; onClick(): void }) {
  return (
    <button type="button" onClick={onClick}
      className="flex h-[26px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-line-strong px-2.5 text-[11.5px] text-fg hover:bg-surface-2 [&_svg]:text-accent">
      {icon}{label}
    </button>
  )
}

export function Toolbar() {
  const { t } = useT()
  const zoom = useEditor((s) => s.zoom)
  const snapping = useEditor((s) => s.snapping)
  const hasSel = useEditor((s) => s.selection.length > 0)
  const hasScene = useEditor((s) => !!s.project?.scenes.length)
  const hasMap = useEditor((s) => !!s.project?.scenes.some((x) => x.kind === 'map'))
  const ed = useEditor.getState
  const tools = useSceneTools()
  const addText = () => {
    let id = ''
    ed().apply((p) => { const r = addCard(p, 'bare', t('editor.quick.textSample'), ed().playhead); id = r.id; return r.project }, 'Thêm chữ')
    ed().select([{ track: 'texts', id }])
  }

  const addPrice = () => {
    const { project, playhead, apply, select } = ed()
    if (!project) return
    const dur = projectDuration(project)
    const start = Math.max(0, Math.min(playhead, dur - 3))
    const item: TextItem = {
      id: uid('it_'), kind: 'price', text: t('editor.quick.priceText'), start, duration: Math.min(3, Math.max(1, dur - start)),
      anchor: { type: 'screen', x: 0.5, y: 0.72 }, color: '#0077b6', style: 'tilt', enter: 'pop',
    }
    apply((p) => ({ ...p, texts: [...p.texts, item] }), 'Thêm thẻ giá')
    select([{ track: 'texts', id: item.id }])
  }

  // Thang log cho thanh thu phóng: kéo đều tay ở cả mức gần lẫn xa.
  const toSlider = (z: number) => Math.round((Math.log(z / ZMIN) / Math.log(ZMAX / ZMIN)) * 100)
  const fromSlider = (v: number) => ZMIN * Math.pow(ZMAX / ZMIN, v / 100)

  return (
    <div className="flex h-[38px] shrink-0 items-center gap-1 border-b border-line px-2">
      <Tool label={t('editor.tool.select')} pressed onClick={() => {}}><Cursor size={15} /></Tool>
      <Tool label={t('editor.tool.split')} disabled={!hasSel && !hasScene} onClick={() => ed().splitSelected()}><Scissors size={15} /></Tool>
      <Tool label={t('editor.tool.snap')} pressed={snapping} onClick={() => ed().toggle('snapping')}><Magnet size={15} /></Tool>
      <Tool label={t('editor.tool.delete')} disabled={!hasSel} onClick={() => ed().removeSelected()}><Trash size={15} /></Tool>
      <span className="mx-1.5 h-[18px] w-px bg-line-strong" />
      <div className="flex min-w-0 items-center gap-1.5 overflow-x-auto [scrollbar-width:none]">
        <div className="flex shrink-0 items-center gap-0.5">
          {tools.map((x) => <Tool key={x.id} label={x.label} pressed={x.pressed} disabled={x.disabled} onClick={x.run}>{x.icon}</Tool>)}
        </div>
        <span className="mx-1 h-[18px] w-px shrink-0 bg-line-strong" />
        <Quick icon={<TextT size={13} />} label={t('editor.quick.text')} onClick={addText} />
        <Quick icon={<Smiley size={13} />} label={t('editor.panel.stickers')} onClick={() => openSource({ sourceTab: 'stickers' })} />
        <Quick icon={<Sparkle size={13} />} label={t('editor.panel.effects')} onClick={() => openSource({ sourceTab: 'effects' })} />
        <Quick icon={<CurrencyCircleDollar size={13} />} label={t('editor.quick.price')} onClick={addPrice} />
        {hasMap && <>
          <Quick icon={<Path size={13} />} label={t('editor.quick.route')} onClick={() => openSource({ sourceTab: 'map', routePicking: true, drawing: false })} />
          <Quick icon={<Polygon size={13} />} label={t('editor.quick.plot')} onClick={() => openSource({ sourceTab: 'map', drawing: true, routePicking: false })} />
          <Quick icon={<Storefront size={13} />} label={t('editor.quick.amenities')} onClick={() => openSource({ sourceTab: 'map', amenitiesOpen: true })} />
        </>}
      </div>
      <span className="flex-1" />
      <div className="flex shrink-0 items-center gap-1.5 text-fg-2">
        <button type="button" aria-label={t('editor.m.zoomOut')} onClick={() => ed().setZoom(zoom / 1.25)} className="grid h-6 w-6 place-items-center rounded-[4px] hover:text-fg"><MagnifyingGlassMinus size={14} /></button>
        <input
          type="range"
          aria-label={t('editor.zoom')}
          min={0}
          max={100}
          value={toSlider(zoom)}
          onChange={(e) => ed().setZoom(fromSlider(Number(e.target.value)))}
          className="h-1 w-24 cursor-pointer accent-[var(--accent)]"
        />
        <button type="button" aria-label={t('editor.m.zoomIn')} onClick={() => ed().setZoom(zoom * 1.25)} className="grid h-6 w-6 place-items-center rounded-[4px] hover:text-fg"><MagnifyingGlassPlus size={14} /></button>
      </div>
    </div>
  )
}
