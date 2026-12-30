import { FilmStrip, FolderSimple, Images, MapPinArea, MusicNotes, Smiley, Sparkle, TextT } from '@phosphor-icons/react'
import { useT } from '../../i18n'
import { cx } from '../../lib/format'
import { Pane } from '../Panels'
import { useUi, type SourceTab } from '../uiStore'
import { AudioSource } from './AudioSource'
import { CardStyles } from './CardStyles'
import { EffectsSource } from './EffectsSource'
import { MapSource } from './MapSource'
import { PhotoSource } from './PhotoSource'
import { StickerSource } from './StickerSource'
import { VideoSource } from './VideoSource'

function BigTab({ on, Icon, label, onClick }: { on: boolean; Icon: typeof Images; label: string; onClick(): void }) {
  return (
    <button type="button" role="tab" aria-selected={on} onClick={onClick}
      className={cx('flex min-w-0 flex-1 flex-col items-center gap-0.5 rounded-[5px] py-1 text-[11px] leading-tight', on ? 'bg-surface-3 text-fg' : 'text-fg-2 hover:text-fg')}>
      <Icon size={16} className={on ? 'text-accent' : undefined} /><span className="max-w-full truncate">{label}</span>
    </button>
  )
}
const TABS: [SourceTab, typeof Images, 'editor.panel.cards' | 'editor.panel.stickers' | 'editor.panel.effects' | 'editor.panel.audio'][] = [
  ['cards', TextT, 'editor.panel.cards'], ['stickers', Smiley, 'editor.panel.stickers'], ['effects', Sparkle, 'editor.panel.effects'], ['audio', MusicNotes, 'editor.panel.audio'],
]

/** Cột trái: nguồn (video / ảnh dự án / bản đồ), chữ, nhãn dán, hiệu ứng, âm thanh. */
export function SourcePanel() {
  const { t } = useT()
  const tab = useUi((s) => s.sourceTab)
  const set = useUi((s) => s.set)
  const inSource = tab === 'map' || tab === 'videos' || tab === 'photos'
  return (
    <Pane tall head={
      <div role="tablist" className="flex min-w-0 flex-1 items-center gap-0.5">
        <BigTab on={inSource} Icon={FolderSimple} label={t('editor.panel.source')} onClick={() => { if (!inSource) set({ sourceTab: 'videos' }) }} />
        {TABS.map(([v, Icon, k]) => <BigTab key={v} on={tab === v} Icon={Icon} label={t(k)} onClick={() => set({ sourceTab: v })} />)}
      </div>
    }>
      {inSource && (
        <div role="radiogroup" className="mx-2.5 mt-2.5 flex shrink-0 rounded-ctl border border-line bg-bg p-0.5 text-xs">
          {([['videos', FilmStrip, 'editor.panel.videos'], ['photos', Images, 'editor.panel.photosShort'], ['map', MapPinArea, 'editor.panel.map']] as const).map(([v, Icon, k]) => (
            <button key={v} type="button" role="radio" aria-checked={tab === v} onClick={() => set({ sourceTab: v })}
              className={cx('flex flex-1 items-center justify-center gap-1.5 rounded-[5px] py-1.5', tab === v ? 'bg-surface-3 text-fg' : 'text-fg-2 hover:text-fg')}>
              <Icon size={14} />{t(k)}
            </button>
          ))}
        </div>
      )}
      {tab === 'videos' && <VideoSource />}
      {tab === 'map' && <MapSource />}
      {tab === 'photos' && <PhotoSource />}
      {tab === 'cards' && <CardStyles />}
      {tab === 'stickers' && <StickerSource />}
      {tab === 'effects' && <EffectsSource />}
      {tab === 'audio' && <AudioSource />}
    </Pane>
  )
}
