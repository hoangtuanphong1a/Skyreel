import { ArrowClockwise, ArrowCounterClockwise, FlipHorizontal, FlipVertical, Sparkle } from '@phosphor-icons/react'
import type { ReactNode } from 'react'
import type { Backdrop, Look, Placement } from '../../api/types'
import { useT, type Key } from '../../i18n'
import { cx } from '../../lib/format'
import { openSource } from '../layout'
import { useEditor } from '../store'
import { fitOf, isPlain, isStill, PLAIN, STILL, type Visual } from '../preview/visual'
import { flipped, styleAll, styleScene, turned } from '../tools'
import { useUi } from '../uiStore'
import { NumField, Section, Segmented } from './fields'

const BACKS: Backdrop[] = ['black', 'white', 'blur']
export const smallBtn = 'flex h-7 items-center justify-center gap-1.5 whitespace-nowrap rounded-ctl border border-line px-2 text-[11.5px] text-fg-2 hover:border-line-strong hover:text-fg disabled:pointer-events-none disabled:opacity-40'

export function Reset({ show, onClick }: { show: boolean; onClick(): void }) {
  const { t } = useT()
  return show ? <button type="button" onClick={onClick} className="flex items-center gap-1 text-[11px] font-normal text-fg-3 hover:text-fg"><ArrowCounterClockwise size={12} />{t('insp.reset')}</button> : null
}

/** Khung hình và màu, dùng chung cho cảnh video và cảnh ảnh. */
export function VisualProps({ scene }: { scene: Visual }) {
  const { t } = useT()
  const many = useEditor((s) => (s.project?.scenes.length ?? 0) > 1)
  const p = scene.place ?? STILL, l = scene.look ?? PLAIN
  const draft = (patch: object | null) => useUi.getState().set({ draft: patch && { track: 'scenes', id: scene.id, patch } })
  const place = (patch: Partial<Placement>) => styleScene(scene.id, { place: { ...p, ...patch } }, 'Đổi khung hình')
  const look = (patch: Partial<Look>) => styleScene(scene.id, { look: { ...l, ...patch } }, 'Chỉnh màu')
  const frameField = (key: 'zoom' | 'x' | 'y' | 'rotate', label: Key, min: number, max: number, unit: string, k = 100) => (
    <NumField label={t(label)} value={Math.round(p[key] * k)} min={min} max={max} unit={unit} onCommit={(v) => place({ [key]: v / k })} onLive={(v) => draft(v === null ? null : { place: { ...p, [key]: v / k } })} />
  )
  const lookField = (key: 'strength' | 'bright' | 'contrast' | 'sat' | 'warm', label: Key, min = -100) => (
    <NumField label={t(label)} value={Math.round(l[key] * 100)} min={min} max={100} onCommit={(v) => look({ [key]: v / 100 })} onLive={(v) => draft(v === null ? null : { look: { ...l, [key]: v / 100 } })} />
  )
  const toggle = (on: boolean, label: Key, icon: ReactNode, run: () => void) => (
    <button type="button" aria-pressed={on} aria-label={t(label)} title={t(label)} onClick={run} className={cx(smallBtn, 'flex-1', on && 'border-accent bg-accent-soft text-fg')}>{icon}</button>
  )
  return (
    <>
      <Section title={t('insp.frame')} aside={<Reset show={!isStill(scene.place)} onClick={() => styleScene(scene.id, { place: undefined }, 'Đặt lại khung hình')} />}>
        <Segmented label={t('insp.video.fit')} value={fitOf(scene)} onChange={(v) => styleScene(scene.id, { fit: v }, 'Đổi cách đặt hình')}
          options={[{ value: 'contain', label: t('insp.video.contain') }, { value: 'cover', label: t('insp.video.cover') }]} />
        <Segmented label={t('insp.back')} value={scene.backdrop ?? 'black'} onChange={(v) => styleScene(scene.id, { backdrop: v }, 'Đổi nền')}
          options={BACKS.map((b) => ({ value: b, label: t(`insp.back.${b}`) }))} />
        {frameField('zoom', 'insp.frame.zoom', 20, 400, '%')}
        {frameField('x', 'insp.text.x', -100, 100, '%')}
        {frameField('y', 'insp.text.y', -100, 100, '%')}
        {frameField('rotate', 'insp.rotate', -180, 180, '°', 1)}
        <div className="flex gap-1">
          {toggle(!!p.flipH, 'tool.flipH', <FlipHorizontal size={14} />, () => styleScene(scene.id, { place: flipped(scene.place, 'flipH') }, 'Lật hình'))}
          {toggle(!!p.flipV, 'tool.flipV', <FlipVertical size={14} />, () => styleScene(scene.id, { place: flipped(scene.place, 'flipV') }, 'Lật hình'))}
          <button type="button" aria-label={t('tool.turn')} title={t('tool.turn')} onClick={() => styleScene(scene.id, { place: turned(scene.place) }, 'Xoay hình')} className={cx(smallBtn, 'flex-1')}><ArrowClockwise size={14} /></button>
        </div>
        <p className="text-[11px] leading-snug text-fg-3">{t('insp.frame.hint')}</p>
      </Section>
      <Section title={t('insp.look')} aside={<Reset show={!isPlain(scene.look)} onClick={() => styleScene(scene.id, { look: undefined }, 'Bỏ chỉnh màu')} />}>
        <button type="button" onClick={() => openSource({ sourceTab: 'effects' })} className={smallBtn}><Sparkle size={13} />{t('insp.look.pick', { name: t(`look.${l.preset}`) })}</button>
        {l.preset !== 'none' && lookField('strength', 'insp.look.strength', 0)}
        {lookField('bright', 'insp.look.bright')}
        {lookField('contrast', 'insp.look.contrast')}
        {lookField('sat', 'insp.look.sat')}
        {lookField('warm', 'insp.look.warm')}
        {many && <button type="button" onClick={() => styleAll({ look: scene.look }, 'Áp màu cho mọi cảnh')} className={smallBtn}>{t('fx.lookAll')}</button>}
      </Section>
    </>
  )
}
