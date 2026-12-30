import { FilmStrip, FolderSimple, Images, MapPinArea, MusicNotes, Shapes } from '@phosphor-icons/react'
import { useT } from '../../i18n'
import { cx } from '../../lib/format'
import { HeadTab, Pane } from '../Panels'
import { useUi } from '../uiStore'
import { AudioSource } from './AudioSource'
import { CardStyles } from './CardStyles'
import { MapSource } from './MapSource'
import { PhotoSource } from './PhotoSource'
import { VideoSource } from './VideoSource'

/** Cột trái: nguồn (video / ảnh dự án / bản đồ), kiểu thẻ, âm thanh. */
export function SourcePanel() {
  const { t } = useT()
  const tab = useUi((s) => s.sourceTab)
  const set = useUi((s) => s.set)
  const inSource = tab === 'map' || tab === 'videos' || tab === 'photos'
  return (
    <Pane head={
      <div role="tablist" className="flex items-center gap-1">
        <HeadTab on={inSource} icon={<FolderSimple size={14} />} label={t('editor.panel.source')} onClick={() => { if (!inSource) set({ sourceTab: 'videos' }) }} />
        <HeadTab on={tab === 'cards'} icon={<Shapes size={14} />} label={t('editor.panel.cards')} onClick={() => set({ sourceTab: 'cards' })} />
        <HeadTab on={tab === 'audio'} icon={<MusicNotes size={14} />} label={t('editor.panel.audio')} onClick={() => set({ sourceTab: 'audio' })} />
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
      {tab === 'audio' && <AudioSource />}
    </Pane>
  )
}
