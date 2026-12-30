import { Smiley, TextT } from '@phosphor-icons/react'
import type { CardStyle, FontId, TextItem } from '../../api/types'
import { useUser } from '../../app/session'
import { useT } from '../../i18n'
import { hasPlate } from '../export/card'
import { useEditor } from '../store'
import { useUi } from '../uiStore'
import { ColorField, Head, NumField, Section, VIDEO_COLORS, Segmented, TextField, TimingFields } from './fields'

const STYLES: CardStyle[] = ['tilt', 'box', 'strip', 'bare', 'pin']
const FONTS: FontId[] = ['sans', 'serif', 'script', 'mono']
const ENTERS: TextItem['enter'][] = ['pop', 'slide', 'fade']

export function TextProps({ item }: { item: TextItem }) {
  const { t, tc, num } = useT()
  const { user } = useUser()
  const center = useEditor((s) => s.project!.center)
  const ref = { track: 'texts' as const, id: item.id }
  const upd = (patch: Partial<TextItem>, label = 'Sửa thẻ') => useEditor.getState().updateItem(ref, patch, label)
  const a = item.anchor, sticker = item.kind === 'sticker'
  const live = (key: 'size' | 'rotate', k = 1) => (v: number | null) => useUi.getState().set({ draft: v === null ? null : { track: 'texts', id: item.id, patch: { [key]: v / k } } })
  return (
    <>
      <Head icon={sticker ? <Smiley size={15} /> : <TextT size={15} />} title={t(sticker ? 'insp.sticker' : 'insp.text.title')} sub={tc(item.text)} />
      {!sticker && <Section>
        <TextField label={t(`insp.text.main.${item.kind}`)} value={item.text} onCommit={(v) => upd({ text: v }, 'Sửa chữ')} />
        <TextField label={t('insp.text.sub')} value={item.sub ?? ''} onCommit={(v) => upd({ sub: v || undefined }, 'Sửa chữ')} />
        <Segmented label={t('insp.text.font')} cols={2} value={item.font ?? 'sans'} onChange={(v) => upd({ font: v }, 'Đổi phông')}
          options={FONTS.map((f) => ({ value: f, label: t(`insp.font.${f}`) }))} />
      </Section>}
      <Section>
        <NumField label={t('insp.text.size')} value={Math.round((item.size ?? 1) * 100)} min={40} max={300} step={5} unit="%" onCommit={(v) => upd({ size: v / 100 }, 'Đổi cỡ')} onLive={live('size', 100)} />
        <NumField label={t('insp.rotate')} value={item.rotate ?? 0} min={-180} max={180} unit="°" onCommit={(v) => upd({ rotate: v }, 'Xoay')} onLive={live('rotate')} />
      </Section>
      {!sticker && <Section>
        <Segmented label={t('insp.text.style')} cols={3} value={item.style} onChange={(v) => upd({ style: v }, 'Đổi kiểu thẻ')}
          options={STYLES.map((s) => ({ value: s, label: t(`insp.style.${s}`) }))} />
        {hasPlate(item) && item.style !== 'strip' && <ColorField label={t('insp.text.plate')} value={item.color} colors={VIDEO_COLORS} brand={user?.brand.color} onChange={(c) => upd({ color: c }, 'Đổi màu')} />}
        <ColorField label={t('insp.text.ink')} value={item.ink ?? ''} colors={VIDEO_COLORS} brand={user?.brand.color} onChange={(c) => upd({ ink: c === item.ink ? undefined : c }, 'Đổi màu chữ')} />
        <Segmented label={t('insp.text.outline')} value={item.outline ? 'on' : 'off'} onChange={(v) => upd({ outline: v === 'on' }, 'Viền chữ')}
          options={[{ value: 'off', label: t('common.off') }, { value: 'on', label: t('common.on') }]} />
      </Section>}
      <Section>
        <Segmented label={t('insp.text.anchor')} value={a.type} onChange={(v) => upd({ anchor: v === 'geo' ? { type: 'geo', at: center } : { type: 'screen', x: 0.5, y: 0.7 } }, 'Đổi điểm gắn')}
          options={[{ value: 'geo', label: t('insp.text.anchorGeo') }, { value: 'screen', label: t('insp.text.anchorScreen') }]} />
        {a.type === 'geo'
          ? <p className="text-[11px] leading-snug text-fg-3">{t('insp.text.geoHint')} <span className="tabular-nums text-fg-2">{num(a.at[1], 5)}, {num(a.at[0], 5)}</span></p>
          : <>
              <NumField label={t('insp.text.x')} value={Math.round(a.x * 100)} min={0} max={100} unit="%" onCommit={(v) => upd({ anchor: { ...a, x: v / 100 } }, 'Dời thẻ')} />
              <NumField label={t('insp.text.y')} value={Math.round(a.y * 100)} min={0} max={100} unit="%" onCommit={(v) => upd({ anchor: { ...a, y: v / 100 } }, 'Dời thẻ')} />
            </>}
      </Section>
      <Section>
        <Segmented label={t('insp.text.enter')} value={item.enter} onChange={(v) => upd({ enter: v }, 'Đổi hiệu ứng')}
          options={ENTERS.map((e) => ({ value: e, label: t(`insp.enter.${e}`) }))} />
      </Section>
      <TimingFields refItem={ref} />
    </>
  )
}
