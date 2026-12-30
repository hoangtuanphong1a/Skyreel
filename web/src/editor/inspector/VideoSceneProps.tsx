import { FilmStrip } from '@phosphor-icons/react'
import type { VideoScene } from '../../api/types'
import { useT } from '../../i18n'
import { useEditor } from '../store'
import { setSpeed, trimItem } from '../timeline'
import { Head, NumField, Section, Segmented, TextField } from './fields'
import { VisualProps } from './VisualProps'

const SPEEDS = ['0.25', '0.5', '1', '1.5', '2', '4']

export function VideoSceneProps({ scene }: { scene: VideoScene }) {
  const { t, num } = useT()
  const ref = { track: 'scenes' as const, id: scene.id }
  const { updateItem, apply } = useEditor.getState()
  const end = scene.in + scene.duration * scene.speed, min = Math.min(0.5 * scene.speed, scene.srcDur)
  const trim = (edge: 'start' | 'end', at: number) => apply((p) => (scene.reverse
    ? trimItem(p, ref, edge === 'start' ? 'end' : 'start', scene.start + (end - at) / scene.speed)
    : trimItem(p, ref, edge, scene.start + (at - scene.in) / scene.speed)), 'Đổi đoạn lấy')
  return (
    <>
      <Head icon={<FilmStrip size={15} />} title={t('insp.video.title')} sub={scene.label} />
      <Section>
        <TextField label={t('insp.name')} value={scene.label} onCommit={(v) => updateItem(ref, { label: v }, 'Đổi tên cảnh')} />
        <NumField label={t('insp.audio.volume')} value={Math.round(scene.volume * 100)} min={0} max={100} unit="%" onCommit={(v) => updateItem(ref, { volume: v / 100 }, 'Đổi âm lượng')} />
        <Segmented label={t('insp.photo.speed')} cols={3} value={String(scene.speed)} onChange={(v) => apply((p) => setSpeed(p, scene.id, Number(v)), 'Đổi tốc độ')}
          options={SPEEDS.map((v) => ({ value: v, label: `${num(Number(v), v.split('.')[1]?.length ?? 0)}x` }))} />
        {(scene.reverse || scene.speed !== 1) && <p className="text-[11px] leading-snug text-fg-3">{t(scene.reverse ? 'insp.video.reversed' : 'insp.video.pitch')}</p>}
      </Section>
      <Section title={t('insp.video.part')}>
        <NumField label={t('insp.from')} value={scene.in} min={0} max={Math.max(0, end - min)} step={0.1} unit="s" slider={false} onCommit={(v) => trim('start', v)} />
        <NumField label={t('insp.to')} value={end} min={scene.in + min} max={scene.srcDur} step={0.1} unit="s" slider={false} onCommit={(v) => trim('end', v)} />
        <p className="text-[11px] leading-snug text-fg-3">{t('insp.video.partHint', { n: num(scene.srcDur, 1) })}</p>
      </Section>
      <VisualProps scene={scene} />
    </>
  )
}
