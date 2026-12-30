import { useMediaFiles } from '../../api/media'
import type { AudioItem, Project } from '../../api/types'
import type { LaneId, LaneState } from '../uiStore'

/** Vị trí trong tệp ở giây t của video; null = lúc này không kêu. */
export function audioPos(a: AudioItem, t: number): number | null {
  if (!a.mediaId || !a.srcDur || t < a.start || t >= a.start + a.duration) return null
  const at = (a.in ?? 0) + t - a.start
  return a.track === 'music' ? at % a.srcDur : at < a.srcDur ? at : null
}

export function audioVolume(a: AudioItem, t: number): number {
  const into = t - a.start, left = a.start + a.duration - t
  return a.volume * Math.min(1, a.fadeIn ? into / a.fadeIn : 1, a.fadeOut ? left / a.fadeOut : 1)
}

const els = new Map<string, HTMLAudioElement>()

/** Giữ nhạc và giọng đọc khớp với t. running = false khi dừng hoặc khi hình còn đang tải. */
export function syncAudio(p: Project, t: number, running: boolean, lanes: Record<LaneId, LaneState>) {
  for (const [id, el] of els) if (!p.audio.some((a) => a.id === id)) { el.pause(); els.delete(id) }
  for (const a of p.audio) {
    const url = a.mediaId && useMediaFiles.getState()[a.mediaId]?.url
    const pos = running && !(a.track === 'voice' ? lanes.a1 : lanes.a2).muted ? audioPos(a, t) : null
    let el = els.get(a.id)
    if (pos === null || !url) { if (el && !el.paused) el.pause(); continue }
    if (!el) els.set(a.id, (el = new Audio()))
    if (el.src !== url) el.src = url
    el.volume = Math.min(1, Math.max(0, audioVolume(a, t)))
    if (el.paused || Math.abs(el.currentTime - pos) > 0.3) el.currentTime = pos
    if (el.paused) void el.play().catch(() => {})
  }
}

export function stopAudio() { for (const el of els.values()) el.pause(); els.clear() }
