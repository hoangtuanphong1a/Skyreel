import { TextT } from '@phosphor-icons/react'
import type { CardStyle, TextItem } from '../../api/types'
import { useUser } from '../../app/session'
import { useT } from '../../i18n'
import { useEditor } from '../store'
import { ColorField, Head, NumField, PALETTE, Section, Segmented, TextField, TimingFields } from './fields'

const STYLES: CardStyle[] = ['tilt', 'pin', 'bare']
const ENTERS: TextItem['enter'][] = ['pop', 'slide', 'fade']

export function TextProps({ item }: { item: TextItem }) {
  const { t, tc, num } = useT()
  const { user } = useUser()
  const center = useEditor((s) => s.project!.center)
  const ref = { track: 'texts' as const, id: item.id }
  const upd = (patch: Partial<TextItem>, label = 'Sửa thẻ') => useEditor.getState().updateItem(ref, patch, label)
  const a = item.anchor
  return (
    <>
      <Head icon={<TextT size={15} />} title={t('insp.text.title')} sub={tc(item.text)} />
      <Section>
        <TextField label={t(`insp.text.main.${item.kind}`)} value={item.text} onCommit={(v) => upd({ text: v }, 'Sửa chữ')} />
        <TextField label={t('insp.text.sub')} value={item.sub ?? ''} onCommit={(v) => upd({ sub: v || undefined }, 'Sửa chữ')} />
      </Section>
      <Section>
        <Segmented label={t('insp.text.style')} value={item.style} onChange={(v) => upd({ style: v }, 'Đổi kiểu thẻ')}
          options={STYLES.map((s) => ({ value: s, label: t(`insp.style.${s}`) }))} />
        <ColorField label={t('insp.color')} value={item.color} colors={PALETTE} brand={user?.brand.color} onChange={(c) => upd({ color: c }, 'Đổi màu')} />
      </Section>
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
