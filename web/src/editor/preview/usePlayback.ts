import { useEffect } from 'react'
import { formatNum, translate, useLang } from '../../i18n'
import { toast } from '../../ui/Toast'
import { useEditor } from '../store'
import { projectDuration } from '../timeline'
import { useUi } from '../uiStore'
import { cameraNow } from './playback'

/** Vòng phát bằng requestAnimationFrame: đẩy playhead theo thời gian thật, dừng ở cuối. */
export function usePlayback() {
  useEffect(() => {
    let raf = 0
    let last = 0
    const tick = (now: number) => {
      const ed = useEditor.getState()
      if (ed.playing && ed.project) {
        const dt = last ? (now - last) / 1000 : 0
        const dur = projectDuration(ed.project)
        const next = ed.playhead + dt
        if (next >= dur) { ed.setPlayhead(dur); ed.setPlaying(false) }
        else ed.setPlayhead(next)
      }
      last = useEditor.getState().playing ? now : 0
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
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
