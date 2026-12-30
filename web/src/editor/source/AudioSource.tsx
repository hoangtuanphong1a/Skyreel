import { Microphone, MusicNotes, Trash } from '@phosphor-icons/react'
import { useCallback, useEffect, useState } from 'react'
import { addMediaFile, deleteMedia, listMedia, openMedia, useMediaFiles, type MediaFile } from '../../api/media'
import type { AudioItem } from '../../api/types'
import { useT } from '../../i18n'
import { cx } from '../../lib/format'
import { Segmented } from '../inspector/fields'
import { useEditor } from '../store'
import { addSound, setAudio } from './actions'
import { lengthOf, MediaDrop, useMediaErrors } from './VideoSource'

/** Thư viện âm thanh mẫu. Chưa có tệp thật: chỉ gán nhãn để nhớ ý, không kêu và không vào bản xuất. */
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

/** Nhạc hoặc giọng khách tải lên: có tiếng thật, vào cả bản xuất. */
function Uploads({ track }: { track: AudioItem['track'] }) {
  const { t } = useT()
  const project = useEditor((s) => s.project)!
  const live = useMediaFiles()
  const [list, setList] = useState<MediaFile[]>([])
  const [busy, setBusy] = useState(false)
  const fail = useMediaErrors()
  const used = new Set(project.audio.flatMap((a) => (a.mediaId ? [a.mediaId] : []))), usedKey = [...used].join()
  const reload = useCallback(() => { void listMedia(useEditor.getState().project!).then((l) => { const v = l.filter((m) => m.kind === 'audio'); setList(v); v.forEach((m) => void openMedia(m.id)) }) }, [])
  useEffect(reload, [reload, project.id, usedKey])

  const place = (m: MediaFile) => {
    const ed = useEditor.getState()
    let id = ''
    ed.apply((p) => { const r = addSound(p, track, m, ed.playhead); id = r.id; return r.project }, 'Thêm âm thanh')
    ed.select([{ track: 'audio', id }])
  }
  const upload = async (files: File[]) => {
    setBusy(true)
    for (const f of files) {
      try { const m = await addMediaFile(project.id, f, 'audio'); if (useEditor.getState().project?.id === project.id) place(m) } catch (e) { fail(e, f.name) }
    }
    setBusy(false); reload()
  }
  return (
    <>
      <MediaDrop kind="audio" busy={busy} label={t(track === 'music' ? 'src.upMusic' : 'src.upVoice')} hint={t(track === 'music' ? 'src.upMusicHint' : 'src.upVoiceHint')} onFiles={(f) => void upload(f)} />
      {list.map((m) => (
        <div key={m.id} className="flex items-center gap-2 rounded-ctl border border-line bg-surface-2 px-2 py-1.5">
          <span className="flex min-w-0 flex-1 flex-col leading-tight">
            <span title={m.name} className="truncate text-xs text-fg">{m.name}</span>
            <small className="text-[11px] tabular-nums text-fg-3">{live[m.id]?.state === 'error' ? t('vid.lostShort') : lengthOf(m.duration)}</small>
          </span>
          {!used.has(m.id) && <button type="button" aria-label={t('vid.delete', { name: m.name })} onClick={() => void deleteMedia(m.id).then(reload)} className="grid size-6 place-items-center rounded-ctl text-fg-3 hover:text-danger"><Trash size={13} /></button>}
          <button type="button" aria-label={t('vid.add', { name: m.name })} disabled={live[m.id]?.state !== 'ready'} onClick={() => place(m)}
            className="h-6 shrink-0 rounded-ctl border border-line-strong px-2 text-[11px] font-semibold text-fg hover:bg-surface-3 disabled:opacity-50">{t('src.use')}</button>
        </div>
      ))}
    </>
  )
}

function Group({ track, title, items }: { track: AudioItem['track']; title: string; items: typeof MUSIC }) {
  const { t, tc } = useT()
  const cur = useEditor((s) => s.project?.audio.find((a) => a.track === track && !a.mediaId)?.source)
  return (
    <section className="flex flex-col gap-1.5">
      <h3 className="px-0.5 text-[11.5px] font-semibold text-fg">{title}</h3>
      <Uploads track={track} />
      <p className="mt-1 text-[11px] leading-snug text-fg-3">{t('src.samples')}</p>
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
  const duck = useEditor((s) => !!s.project?.duck)
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-auto p-2.5">
      <section className="flex flex-col gap-1.5">
        <Segmented label={t('src.duck')} value={duck ? 'on' : 'off'} onChange={(v) => useEditor.getState().apply((p) => ({ ...p, duck: v === 'on' }), 'Tự hạ nhạc')}
          options={[{ value: 'off', label: t('common.off') }, { value: 'on', label: t('common.on') }]} />
        <p className="text-[11px] leading-snug text-fg-3">{t('src.duckHint')}</p>
      </section>
      <Group track="music" title={t('src.music')} items={MUSIC} />
      <Group track="voice" title={t('src.voice')} items={VOICES} />
    </div>
  )
}
