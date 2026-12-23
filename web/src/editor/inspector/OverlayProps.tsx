import { MapPin, Path, Polygon } from '@phosphor-icons/react'
import type { Overlay } from '../../api/types'
import { useUser } from '../../app/session'
import { useT } from '../../i18n'
import { useEditor } from '../store'
import { ColorField, Head, NumField, PALETTE, Section, TextField, TimingFields } from './fields'

const ICON = { plot: Polygon, route: Path, pin: MapPin }

export function OverlayProps({ item }: { item: Overlay }) {
  const { t, tc } = useT()
  const { user } = useUser()
  const ref = { track: 'overlays' as const, id: item.id }
  const upd = (patch: Partial<Overlay>, label = 'Sửa lớp bản đồ') => useEditor.getState().updateItem(ref, patch, label)
  const Icon = ICON[item.kind]
  return (
    <>
      <Head icon={<Icon size={15} />} title={t(`insp.overlay.${item.kind}`)} sub={tc(item.name)} />
      <Section>
        <TextField label={t('insp.name')} value={tc(item.name)} onCommit={(v) => upd({ name: v }, 'Đổi tên')} />
        <ColorField label={t('insp.color')} value={item.color} colors={PALETTE} brand={user?.brand.color} onChange={(c) => upd({ color: c }, 'Đổi màu')} />
        {item.kind === 'route' && (
          <>
            <NumField label={t('insp.overlay.width')} value={item.width ?? 5} min={2} max={12} unit="px" onCommit={(v) => upd({ width: v }, 'Đổi độ dày')} />
            {item.minutes !== undefined && <p className="text-[11px] text-fg-2">{t('insp.overlay.minutes', { m: item.minutes })}</p>}
            {item.estimated && <p className="text-[11px] leading-snug text-fg-3">{t('insp.overlay.estimated')}</p>}
          </>
        )}
      </Section>
      <TimingFields refItem={ref} />
    </>
  )
}
