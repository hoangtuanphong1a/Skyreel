import { useMediaFiles } from '../../api/media'
import type { Project, VideoScene } from '../../api/types'
import { sceneAt } from '../timeline'
import { useUi } from '../uiStore'

/**
 * Phát các cảnh video bằng hai thẻ <video> thay phiên: một thẻ đang phát, thẻ kia mở sẵn cảnh kế
 * và dừng ở khung đầu, nên qua chỗ cắt không phải chờ. Khi phát, thời gian lấy từ chính video.
 */
export class VideoPlayer {
  private cur = 0
  private scene: (string | null)[] = [null, null]
  private want: (number | null)[] = [null, null]
  private els: [HTMLVideoElement, HTMLVideoElement]
  /** hình còn đang tải: đồng hồ đứng lại, nhạc cũng phải chờ */
  stalled = false

  constructor(els: [HTMLVideoElement, HTMLVideoElement]) {
    this.els = els
    els.forEach((el, i) => { el.onseeked = () => { const w = this.want[i]; this.want[i] = null; if (w !== null) this.jump(i, w) } })
    stack.at(-1)?.pause()
    stack.push(this)
  }

  destroy() {
    stack.splice(stack.indexOf(this), 1)
    this.els.forEach((el) => { el.onseeked = null; if (el.src) { el.pause(); el.removeAttribute('src'); el.load() } })
  }

  /** Tua một thẻ; đang tua dở thì chỉ nhớ đích mới nhất, tránh dồn hàng chục lần tua khi kéo nhanh. */
  private jump(i: number, at: number) {
    const el = this.els[i]
    if (el.seeking) { this.want[i] = at; return }
    if (Math.abs(el.currentTime - at) > 0.004) el.currentTime = at
  }

  private load(i: number, s: VideoScene, at: number): boolean {
    const el = this.els[i], url = useMediaFiles.getState()[s.mediaId]?.url
    if (!url) return false
    if (el.src !== url) { el.src = url; this.want[i] = null }
    this.tune(el, s)
    this.scene[i] = s.id
    this.jump(i, at)
    return true
  }

  private tune(el: HTMLVideoElement, s: VideoScene) {
    if (el.playbackRate !== s.speed) el.defaultPlaybackRate = el.playbackRate = s.speed
    el.volume = s.volume
    el.muted = useUi.getState().silent
    el.style.objectFit = s.fit
  }

  private reveal(on: boolean) { this.els.forEach((el, i) => { el.style.visibility = on && i === this.cur ? 'visible' : 'hidden' }) }
  pause() { this.els.forEach((el) => { if (!el.paused) el.pause() }) }

  /** Đứng hình tại t (đang dừng, tua, hoặc vừa sửa dự án). */
  show(p: Project, t: number) {
    this.pause()
    const s = sceneAt(p, t)
    if (s?.kind !== 'video') { this.reveal(false); return }
    // cuối cảnh thì lùi nửa khung để còn thấy hình cuối
    const local = Math.min(t - s.start, s.duration - 1 / 60)
    if (this.scene[this.cur] !== s.id && this.scene[1 - this.cur] === s.id) this.cur = 1 - this.cur
    this.reveal(this.load(this.cur, s, s.in + Math.max(0, local) * s.speed))
  }

  /** Đang phát ở t, trả về thời điểm mới. Trả lại đúng t khi video còn đang tải. */
  advance(p: Project, t: number, dt: number): number {
    this.stalled = false
    const s = sceneAt(p, t), i = s ? p.scenes.indexOf(s) : -1, next = p.scenes[i + 1]
    if (s?.kind !== 'video') { this.pause(); this.reveal(false); this.prepare(next, null); return t + dt }
    const live = useMediaFiles.getState()[s.mediaId]
    if (!live?.url) { this.pause(); this.reveal(false); return live?.state === 'error' ? t + dt : this.wait(t) }
    const at = s.in + (t - s.start) * s.speed
    if (this.scene[this.cur] !== s.id) {
      const el = this.els[this.cur]
      if (el.src === live.url && Math.abs(el.currentTime - at) < 0.12) this.load(this.cur, s, el.currentTime) // cảnh liền mạch: phát tiếp
      else { el.pause(); if (this.scene[1 - this.cur] === s.id) this.cur = 1 - this.cur; this.load(this.cur, s, at) }
    }
    const el = this.els[this.cur]
    this.reveal(true)
    this.tune(el, s)
    this.prepare(next, s)
    if (el.seeking || el.readyState < 2) return this.wait(t)
    if (Math.abs(el.currentTime - at) > 0.3 && !el.ended) { this.jump(this.cur, at); return this.wait(t) }
    const end = s.start + s.duration, now = s.start + (el.currentTime - s.in) / s.speed
    if (el.ended || now >= end - 1 / 90) return end
    if (el.paused) void el.play().catch(() => {})
    return Math.max(t, now)
  }

  private wait(t: number) { this.stalled = true; return t }

  /** Mở sẵn cảnh kế ở thẻ còn lại, trừ khi cảnh kế chỉ là phần tiếp theo của cùng video. */
  private prepare(n: Project['scenes'][number] | undefined, s: VideoScene | null) {
    if (n?.kind !== 'video' || this.scene[1 - this.cur] === n.id) return
    if (s && s.mediaId === n.mediaId && s.speed === n.speed && Math.abs(s.in + s.duration * s.speed - n.in) < 0.002) return
    this.load(1 - this.cur, n, n.in)
  }
}

/** Xem thử toàn màn hình có bộ phát riêng nằm trên bộ phát của khung xem trước; chỉ bộ trên cùng chạy. */
const stack: VideoPlayer[] = []
export const activePlayer = () => stack.at(-1)
