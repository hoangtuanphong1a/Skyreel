import { ArrowsHorizontal, ArrowsIn, ArrowsOut, ImageSquare, Pause, PersonSimpleWalk } from '@phosphor-icons/react'
import type { PhotoMotion, PhotoScene } from '../../api/types'
import { useT } from '../../i18n'
import { useEditor } from '../store'
import { useAssetUrl } from '../timeline/Clip'
import { Head, NumField, Section, Segmented, TextField } from './fields'
import { VisualProps } from './VisualProps'

const MOTIONS: { value: PhotoMotion; Icon: typeof ArrowsIn }[] = [
  { value: 'pushIn', Icon: ArrowsIn }, { value: 'pullOut', Icon: ArrowsOut }, { value: 'pan', Icon: ArrowsHorizontal }, { value: 'flyThrough', Icon: PersonSimpleWalk }, { value: 'still', Icon: Pause },
]

export function PhotoSceneProps({ scene }: { scene: PhotoScene }) {
  const { t, tc } = useT()
  const url = useAssetUrl(scene.assetId)
  const ref = { track: 'scenes' as const, id: scene.id }
  const upd = useEditor.getState().updateItem
  return (
    <>
      <Head icon={<ImageSquare size={15} />} title={t('insp.photo.title')} sub={tc(scene.label)} />
      <Section>
        <div className="grid aspect-video place-items-center overflow-hidden rounded-ctl border border-line bg-bg">
          {url ? <img src={url} alt={scene.label} className="h-full w-full object-cover" /> : <p className="px-4 text-center text-[11px] leading-snug text-fg-3">{t('insp.photo.empty')}</p>}
        </div>
        <TextField label={t('insp.name')} value={tc(scene.label)} onCommit={(v) => upd(ref, { label: v }, 'Đổi tên cảnh')} />
        <NumField label={t('insp.duration')} value={scene.duration} min={0.5} max={15} step={0.1} unit="s" slider={false} onCommit={(v) => upd(ref, { duration: v }, 'Đổi thời lượng')} />
      </Section>
      <Section>
        <Segmented label={t('insp.photo.motion')} cols={2} value={scene.motion} onChange={(v) => upd(ref, { motion: v }, 'Đổi chuyển động')}
          options={MOTIONS.map(({ value, Icon }) => ({ value, label: t(`insp.motion.${value}`), icon: <Icon size={14} /> }))} />
        {scene.motion !== 'still' && <NumField label={t('insp.photo.speed')} value={scene.speed} min={0.5} max={2} step={0.1} unit="×" onCommit={(v) => upd(ref, { speed: v }, 'Đổi tốc độ')} />}
      </Section>
      <VisualProps scene={scene} />
    </>
  )
}
