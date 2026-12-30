import { useEffect } from 'react'
import { formatNum, translate, useLang } from '../../i18n'
import { toast } from '../../ui/Toast'
import { useEditor } from '../store'
import { projectDuration } from '../timeline'
import { useUi } from '../uiStore'
import { stopAudio, syncAudio } from './audioPlayer'
import { cameraNow } from './playback'
import { activePlayer } from './videoPlayer'

/** Vòng phát bằng requestAnimationFrame: playhead đi theo video đang phát, cảnh khác thì theo đồng hồ; dừng ở cuối. */
export function usePlayback() {
  useEffect(() => {
    let raf = 0
    let last = 0
    const tick = (now: number) => {
      const ed = useEditor.getState()
      if (ed.playing && ed.project) {
        const dt = last ? (now - last) / 1000 : 0
        const dur = projectDuration(ed.project)
        const player = activePlayer(), ui = useUi.getState()
        const next = player ? player.advance(ed.project, ed.playhead, dt) : ed.playhead + dt
        syncAudio(ed.project, ed.playhead, !player?.stalled && !ui.silent, ui.lanes)
        if (next >= dur) { ed.setPlayhead(dur); ed.setPlaying(false) }
        else ed.setPlayhead(next)
      }
      last = useEditor.getState().playing ? now : 0
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    // chuyển sang tab khác thì trình duyệt ngừng vòng phát nhưng video vẫn chạy tiếp: dừng hẳn
    const hide = () => { if (document.hidden) useEditor.getState().setPlaying(false) }
    document.addEventListener('visibilitychange', hide)
    const off = useEditor.subscribe((s, prev) => { if (prev.playing && !s.playing && s.project) syncAudio(s.project, s.playhead, false, useUi.getState().lanes) })
    return () => { cancelAnimationFrame(raf); document.removeEventListener('visibilitychange', hide); off(); stopAudio() }
  }, [])

  // Camera kéo tay chỉ có nghĩa tại đúng thời điểm đó: đổi playhead hoặc phát thì bỏ.
  useEffect(() => useEditor.subscribe((s, prev) => {
    if ((s.playhead !== prev.playhead || (s.playing && !prev.playing)) && useUi.getState().liveCam) useUi.getState().set({ liveCam: null })
  }), [])
}

/** Đặt keyframe camera tại playhead (phím K). Trả false nếu playhead không nằm trên cảnh bản đồ. */
export function setKeyframeHere(): boolean {
  const ed = useEditor.getState()
  if (!ed.project) return false
  const now = cameraNow(ed.project, ed.playhead, useUi.getState().liveCam)
  if (!now) return false
  ed.setKey(now.scene.id, now.cam)
  useUi.getState().set({ liveCam: null })
  const lang = useLang.getState().lang
  toast(translate(lang, 'editor.kf.done', { t: `${formatNum(lang, ed.playhead, 1)}s` }), 'success')
  return true
}
