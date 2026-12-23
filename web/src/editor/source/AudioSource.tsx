import { Microphone, MusicNotes, SpeakerHigh } from '@phosphor-icons/react'
import type { AudioItem } from '../../api/types'
import { useT } from '../../i18n'
import { cx } from '../../lib/format'
import { useEditor } from '../store'
import { setAudio } from './actions'

/** Thư viện âm thanh mẫu. Chưa có file thật: chỉ gán nhãn, nghe thử làm sau. */
export const MUSIC = [
  { source: 'nhac-nhe-1', label: 'Nhạc nền nhẹ' },
  { source: 'nhac-sang-2', label: 'Nhạc sáng, nhịp vừa' },
  { source: 'nhac-sang-trong-3', label: 'Nhạc sang trọng, chậm' },
  { source: 'nhac-tre-4', label: 'Nhạc trẻ, nhịp nhanh' },
]
export const VOICES = [
  { source: 'giong-nam-nam', label: 'Giọng nam, miền Nam' },
  { source: 'giong-nu-bac', label: 'Giọng nữ, miền Bắc' },
  { source: 'giong-nu-nam', label: 'Giọng nữ, miền Nam' },
]

function Group({ track, title, items }: { track: AudioItem['track']; title: string; items: typeof MUSIC }) {
  const { t, tc } = useT()
  const cur = useEditor((s) => s.project?.audio.find((a) => a.track === track)?.source)
  return (
    <section className="flex flex-col gap-1.5">
      <h3 className="px-0.5 text-[11.5px] font-semibold text-fg">{title}</h3>
      {items.map((it) => {
        const on = cur === it.source
        return (
          <div key={it.source} className={cx('flex items-center gap-2 rounded-ctl border px-2 py-1.5', on ? 'border-accent bg-accent-soft' : 'border-line bg-surface-2')}>
            <span className="grid size-7 shrink-0 place-items-center rounded-full bg-surface-3 text-fg-2">
              {track === 'music' ? <MusicNotes size={14} /> : <Microphone size={14} />}
            </span>
            <span className="min-w-0 flex-1 truncate text-xs text-fg">{tc(it.label)}</span>
            <button type="button" disabled={on} aria-pressed={on}
              onClick={() => useEditor.getState().apply((p) => setAudio(p, track, it.source, it.label), 'Đổi âm thanh')}
              className={cx('h-6 shrink-0 rounded-ctl px-2 text-[11px] font-semibold', on ? 'text-accent' : 'border border-line-strong text-fg hover:bg-surface-3')}>
              {on ? t('src.inUse') : t('src.use')}
            </button>
          </div>
        )
      })}
    </section>
  )
}

export function AudioSource() {
  const { t } = useT()
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-auto p-2.5">
      <span aria-disabled="true" className="flex w-fit items-center gap-1.5 rounded-full border border-line px-2 py-0.5 text-[11px] text-fg-3">
        <SpeakerHigh size={13} />{t('src.listen')}
      </span>
      <Group track="music" title={t('src.music')} items={MUSIC} />
      <Group track="voice" title={t('src.voice')} items={VOICES} />
    </div>
  )
}
