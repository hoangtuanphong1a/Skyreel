import { Microphone, MusicNotes } from '@phosphor-icons/react'
import type { AudioItem } from '../../api/types'
import { useT } from '../../i18n'
import { useEditor } from '../store'
import { Head, NumField, Section, TimingFields } from './fields'

export function AudioProps({ item }: { item: AudioItem }) {
  const { t, tc } = useT()
  const ref = { track: 'audio' as const, id: item.id }
  const upd = (patch: Partial<AudioItem>, label = 'Sửa âm thanh') => useEditor.getState().updateItem(ref, patch, label)
  const max = Math.max(0, item.duration / 2)
  return (
    <>
      <Head icon={item.track === 'music' ? <MusicNotes size={15} /> : <Microphone size={15} />} title={t(`insp.audio.${item.track}`)} sub={tc(item.label)} />
      <Section>
        <NumField label={t('insp.audio.volume')} value={Math.round(item.volume * 100)} min={0} max={100} unit="%" onCommit={(v) => upd({ volume: v / 100 }, 'Đổi âm lượng')} />
        <NumField label={t('insp.audio.fadeIn')} value={item.fadeIn} min={0} max={Math.min(5, max)} step={0.1} unit="s" onCommit={(v) => upd({ fadeIn: v })} />
        <NumField label={t('insp.audio.fadeOut')} value={item.fadeOut} min={0} max={Math.min(5, max)} step={0.1} unit="s" onCommit={(v) => upd({ fadeOut: v })} />
      </Section>
      <TimingFields refItem={ref} />
    </>
  )
}
