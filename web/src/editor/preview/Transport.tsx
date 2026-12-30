import { ArrowsOut, CaretLeft, CaretRight, Compass, CornersOut, Diamond, Pause, Play, SkipBack, SkipForward, SpeakerHigh, SpeakerSlash } from '@phosphor-icons/react'
import type { ReactNode } from 'react'
import { useT } from '../../i18n'
import { cx, formatTimecode } from '../../lib/format'
import { Tooltip } from '../../ui/Tooltip'
import { useEditor } from '../store'
import { projectDuration } from '../timeline'
import { useUi } from '../uiStore'
import { cameraNow } from './playback'
import { setKeyframeHere } from './usePlayback'

const FPS = 30

function Btn({ label, onClick, disabled, children, big }: { label: string; onClick(): void; disabled?: boolean; children: ReactNode; big?: boolean }) {
  return (
    <Tooltip label={label}>
      <button type="button" aria-label={label} aria-disabled={disabled || undefined} onClick={disabled ? undefined : onClick}
        className={cx('grid place-items-center rounded-ctl text-fg-2', disabled ? 'cursor-default opacity-40' : 'hover:bg-surface-2 hover:text-fg',
          big ? 'h-8 w-8 bg-surface-3 text-fg' : 'h-7 w-7')}>
        {children}
      </button>
    </Tooltip>
  )
}

/** Nút HUD bay / Vùng an toàn trên đầu khung xem trước. */
export function ViewChips() {
  const { t } = useT()
  const hud = useEditor((s) => s.hud)
  const safe = useEditor((s) => s.safeArea)
  const toggle = useEditor((s) => s.toggle)
  const hasMap = useEditor((s) => !!s.project?.scenes.some((x) => x.kind === 'map'))
  const chip = (on: boolean) => cx('flex h-6 items-center gap-1 rounded-full border px-2 text-[11px]', on ? 'border-accent bg-accent-soft text-fg' : 'border-line text-fg-2 hover:text-fg')
  return <>
    {hasMap && <button type="button" aria-pressed={hud} onClick={() => toggle('hud')} className={chip(hud)}><Compass size={13} />{t('editor.hud')}</button>}
    <button type="button" aria-pressed={safe} onClick={() => toggle('safeArea')} className={chip(safe)}><CornersOut size={13} />{t('editor.safe')}</button>
  </>
}

export function Transport() {
  const { t } = useT()
  const project = useEditor((s) => s.project)!
  const playhead = useEditor((s) => s.playhead)
  const playing = useEditor((s) => s.playing)
  const liveCam = useUi((s) => s.liveCam)
  const silent = useUi((s) => s.silent)
  const ed = useEditor.getState
  const dur = projectDuration(project)
  const onMap = !playing && !!cameraNow(project, playhead, null)
  return (
    <div className="flex h-11 shrink-0 items-center gap-1 border-t border-line px-2">
      <span className="w-[136px] whitespace-nowrap font-mono text-[11px] tabular-nums text-fg">
        {formatTimecode(playhead)} <span className="text-fg-3">/ {formatTimecode(dur)}</span>
      </span>
      <div className="flex flex-1 items-center justify-center gap-0.5">
        <Btn label={t('editor.tp.start')} onClick={() => { ed().setPlaying(false); ed().setPlayhead(0) }}><SkipBack size={15} weight="fill" /></Btn>
        <Btn label={t('editor.tp.prev')} onClick={() => ed().setPlayhead(playhead - 1 / FPS)}><CaretLeft size={15} weight="bold" /></Btn>
        <Btn big label={t(playing ? 'editor.tp.pause' : 'editor.tp.play')} onClick={() => ed().togglePlay()}>
          {playing ? <Pause size={16} weight="fill" /> : <Play size={16} weight="fill" />}
        </Btn>
        <Btn label={t('editor.tp.next')} onClick={() => ed().setPlayhead(playhead + 1 / FPS)}><CaretRight size={15} weight="bold" /></Btn>
        <Btn label={t('editor.tp.end')} onClick={() => { ed().setPlaying(false); ed().setPlayhead(dur) }}><SkipForward size={15} weight="fill" /></Btn>
      </div>
      <div className="flex w-[136px] items-center justify-end gap-0.5">
        {onMap && (
          <Tooltip label={liveCam ? t('editor.kf.live') : t('editor.kf.set')}>
            <button type="button" aria-label={t('editor.kf.set')} onClick={setKeyframeHere}
              className={cx('grid h-7 w-7 place-items-center rounded-ctl hover:bg-surface-2', liveCam ? 'text-accent' : 'text-fg-2 hover:text-fg')}>
              <Diamond size={15} weight={liveCam ? 'fill' : 'regular'} />
            </button>
          </Tooltip>
        )}
        <Btn label={t(silent ? 'editor.tp.unmute' : 'editor.tp.mute')} onClick={() => useUi.getState().set({ silent: !silent })}>{silent ? <SpeakerSlash size={15} /> : <SpeakerHigh size={15} />}</Btn>
        <Btn label={t('editor.tp.full')} onClick={() => useUi.getState().set({ fullPreview: true })}><ArrowsOut size={15} /></Btn>
      </div>
    </div>
  )
}
