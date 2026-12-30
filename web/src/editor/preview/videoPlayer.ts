import { useMediaFiles } from '../../api/media'
import type { Project, Scene, VideoScene } from '../../api/types'
import { ratioOf } from '../../lib/aspects'
import { sceneAt } from '../timeline'
import { useUi } from '../uiStore'
import { boxOf, boxStyle, crossAt, crossStyle, isPlain, placed, sourceAt, transAt, type Cross } from './visual'

/** Một lớp hình: khung ngoài nhận hiệu ứng chuyển cảnh, canvas là nền mờ, video nằm trên. */
export interface VideoLayer { root: HTMLElement; back: HTMLCanvasElement; video: HTMLVideoElement }
const PAD = 10
export const lookId = (s: { id: string }) => `mau-${s.id}`

/**
 * Phát các cảnh video bằng hai thẻ <video> thay phiên: một thẻ đang phát, thẻ kia mở sẵn cảnh kế
 * và dừng ở khung đầu, nên qua chỗ cắt không phải chờ. Khi phát, thời gian lấy từ chính video.
 * Lúc chuyển cảnh thì cả hai cùng chạy: cảnh mới dẫn đồng hồ, cảnh cũ chạy nốt phần đuôi, không tiếng.
 */
export class VideoPlayer {
  private cur = 0
  private scene: (string | null)[] = [null, null]
  private want: (number | null)[] = [null, null]
  private styled = ['', '']
  private blur = [false, false]
  private layers: VideoLayer[]
  private els: HTMLVideoElement[]
  /** hình còn đang tải: đồng hồ đứng lại, nhạc cũng phải chờ */
  stalled = false

  constructor(layers: [VideoLayer, VideoLayer]) {
    this.layers = layers
    this.els = layers.map((l) => l.video)
    this.els.forEach((el, i) => {
      el.onseeked = () => { const w = this.want[i]; this.want[i] = null; if (w !== null) this.jump(i, w); this.paint(i) }
      el.onloadeddata = () => this.paint(i)
    })
    stack.at(-1)?.pause()
    stack.push(this)
  }

  destroy() {
    stack.splice(stack.indexOf(this), 1)
    this.els.forEach((el) => { el.onseeked = el.onloadeddata = null; if (el.src) { el.pause(); el.removeAttribute('src'); el.load() } })
  }

  /** Chụp khung hình đang đứng, cỡ gốc của video. null khi cảnh ở playhead không phải video. */
  async still(sceneId: string): Promise<HTMLCanvasElement | null> {
    const i = this.scene.indexOf(sceneId), el = this.els[i]
    if (!el) return null
    for (let n = 0; n < 60 && (el.seeking || el.readyState < 2); n++) await new Promise((ok) => setTimeout(ok, 50))
    if (!el.videoWidth || el.readyState < 2) return null
    const cv = document.createElement('canvas')
    cv.width = el.videoWidth; cv.height = el.videoHeight
    cv.getContext('2d')?.drawImage(el, 0, 0)
    return cv
  }

  /** Tua một thẻ; đang tua dở thì chỉ nhớ đích mới nhất, tránh dồn hàng chục lần tua khi kéo nhanh. */
  private jump(i: number, at: number) {
    const el = this.els[i]
    if (el.seeking) { this.want[i] = at; return }
    if (Math.abs(el.currentTime - at) > 0.004) el.currentTime = at
  }

  private load(i: number, s: VideoScene, at: number, p: Project): boolean {
    const el = this.els[i], url = useMediaFiles.getState()[s.mediaId]?.url
    if (!url) return false
    if (el.src !== url) { el.src = url; this.want[i] = null }
    this.tune(i, s, p)
    this.scene[i] = s.id
    this.jump(i, at)
    return true
  }

  private tune(i: number, s: VideoScene, p: Project) {
    const el = this.els[i], { root, back } = this.layers[i], file = useMediaFiles.getState()[s.mediaId]?.file
    if (el.playbackRate !== s.speed) el.defaultPlaybackRate = el.playbackRate = s.speed
    el.volume = s.volume
    el.muted = useUi.getState().silent || !!s.reverse
    const key = JSON.stringify([s.id, s.fit, s.place, s.backdrop, !isPlain(s.look), p.aspect, file?.width])
    if (this.styled[i] === key) return
    this.styled[i] = key
    const own = placed(s) && !!file?.width, filter = isPlain(s.look) ? '' : `url(#${lookId(s)})`
    el.style.cssText = `visibility:inherit;position:absolute;inset:0;width:100%;height:100%;object-fit:${s.fit};filter:${filter || 'none'}`
    if (own) Object.assign(el.style, { inset: 'auto' }, boxStyle(boxOf(s, file.width, file.height, ratioOf(p.aspect))))
    root.style.background = own && s.backdrop === 'white' ? '#fff' : '#000'
    this.blur[i] = own && s.backdrop === 'blur'
    back.style.display = this.blur[i] ? 'block' : 'none'
    back.style.filter = `${filter} blur(4.4cqw)`
    this.paint(i)
  }

  /** Nền mờ: chép khung hình hiện tại vào canvas nhỏ, phần làm mờ để CSS lo. */
  private paint(i: number) {
    const el = this.els[i], cv = this.layers[i].back, box = this.layers[i].root
    if (!this.blur[i] || el.readyState < 2 || !el.videoWidth) return
    const w = 68, h = Math.max(1, Math.round((w * box.clientHeight) / Math.max(1, box.clientWidth))), W = w + 2 * PAD, H = h + 2 * PAD
    if (cv.width !== W || cv.height !== H) {
      cv.width = W; cv.height = H
      Object.assign(cv.style, { left: `${(-PAD / w) * 100}%`, top: `${(-PAD / h) * 100}%`, width: `${(W / w) * 100}%`, height: `${(H / h) * 100}%` })
    }
    const g = cv.getContext('2d')
    if (!g) return
    // phần video vừa lấp kín khung, rồi kéo dài mép ra lề như gblur của ffmpeg để mép không bị tối
    const k = Math.max(w / el.videoWidth, h / el.videoHeight), sw = w / k, sh = h / k
    g.drawImage(el, (el.videoWidth - sw) / 2, (el.videoHeight - sh) / 2, sw, sh, PAD, PAD, w, h)
    g.drawImage(cv, PAD, PAD, 1, h, 0, PAD, PAD, h); g.drawImage(cv, PAD + w - 1, PAD, 1, h, PAD + w, PAD, PAD, h)
    g.drawImage(cv, 0, PAD, W, 1, 0, 0, W, PAD); g.drawImage(cv, 0, PAD + h - 1, W, 1, 0, PAD + h, W, PAD)
  }

  /** Hiện lớp của cảnh đang chạy (on) và của cảnh cũ nếu đang chuyển cảnh. */
  private reveal(on: boolean, x: Cross | null) {
    this.layers.forEach(({ root }, i) => {
      const role = x && this.scene[i] === x.from.id ? 'from' : on && i === this.cur ? 'to' : null
      const st = x && role ? crossStyle(x.kind, x.k)[role] : {}, z = root.style
      z.visibility = role ? 'visible' : 'hidden'
      z.zIndex = role === 'from' ? '1' : '2'
      z.opacity = st.opacity === undefined ? '' : String(st.opacity)
      z.transform = st.transform ?? ''
      z.clipPath = String(st.clipPath ?? '')
      z.maskImage = String(st.maskImage ?? '')
    })
  }
  pause(except = -1) { this.els.forEach((el, i) => { if (i !== except && !el.paused) el.pause() }) }

  /** Mở cảnh cũ ở thẻ không dùng tới và đặt đúng chỗ. Trả về số thẻ, -1 nếu cảnh cũ không phải video. */
  private tail(p: Project, t: number, x: Cross | null): number {
    if (x?.from.kind !== 'video') return -1
    const i = this.scene.indexOf(x.from.id), at = sourceAt(x.from, t - x.from.start)
    if (i >= 0) { this.tune(i, x.from, p); this.els[i].muted = true; return i }
    const free = x.to.kind === 'video' ? 1 - this.cur : this.cur
    if (!this.load(free, x.from, at, p)) return -1
    this.els[free].muted = true
    return free
  }

  /** Đứng hình tại t (đang dừng, tua, hoặc vừa sửa dự án). */
  show(p: Project, t: number) {
    this.pause()
    const s = sceneAt(p, t), x = crossAt(p, t)
    let on = false
    if (s?.kind === 'video') {
      // cuối cảnh thì lùi nửa khung để còn thấy hình cuối
      const local = Math.min(t - s.start, s.duration - 1 / 60)
      if (this.scene[this.cur] !== s.id && this.scene[1 - this.cur] === s.id) this.cur = 1 - this.cur
      on = this.load(this.cur, s, sourceAt(s, local), p)
    }
    const i = this.tail(p, t, x)
    if (i >= 0 && x?.from.kind === 'video') this.jump(i, sourceAt(x.from, t - x.from.start))
    this.reveal(on, x)
  }

  /** Đang phát ở t, trả về thời điểm mới. Trả lại đúng t khi video còn đang tải. */
  advance(p: Project, t: number, dt: number): number {
    this.stalled = false
    const s = sceneAt(p, t), i = s ? p.scenes.indexOf(s) : -1, x = crossAt(p, t)
    if (s?.kind !== 'video') {
      const old = this.runTail(p, t, x)
      this.pause(old); this.reveal(false, x)
      if (!x) this.prepare(p, i + 1, null)
      return t + dt
    }
    const live = useMediaFiles.getState()[s.mediaId]
    if (!live?.url) { this.pause(); this.reveal(false, x); return live?.state === 'error' ? t + dt : this.wait(t) }
    const at = sourceAt(s, t - s.start)
    if (this.scene[this.cur] !== s.id) {
      const el = this.els[this.cur]
      if (!x && !s.reverse && el.src === live.url && Math.abs(el.currentTime - at) < 0.12 * Math.max(1, s.speed)) this.load(this.cur, s, el.currentTime, p) // cảnh liền mạch: phát tiếp
      else {
        if (!x) el.pause()
        if (x || this.scene[1 - this.cur] === s.id) this.cur = 1 - this.cur
        this.load(this.cur, s, at, p)
      }
    }
    const el = this.els[this.cur], end = s.start + s.duration
    this.tune(this.cur, s, p)
    if (this.runTail(p, t, x) < 0) { const spare = this.els[1 - this.cur]; if (!spare.paused) spare.pause() }
    this.reveal(true, x)
    this.paint(this.cur)
    if (!x) this.prepare(p, i + 1, s)
    if (s.reverse) {
      // trình duyệt không phát lùi được: tua từng khung theo đồng hồ
      if (!el.paused) el.pause()
      if (el.readyState < 1) return this.wait(t)
      this.jump(this.cur, at)
      return Math.min(end, t + dt)
    }
    if (el.seeking || el.readyState < 2) return this.wait(t)
    if (Math.abs(el.currentTime - at) > 0.3 * Math.max(1, s.speed) && !el.ended) { this.jump(this.cur, at); return this.wait(t) }
    const now = s.start + (el.currentTime - s.in) / s.speed
    if (el.ended || now >= end - 1 / 90) return end
    if (el.paused) void el.play().catch(() => {})
    return Math.max(t, now)
  }

  /** Cho cảnh cũ chạy tiếp trong lúc chuyển cảnh; hết phim gốc hoặc phát ngược thì đứng ở khung cuối. */
  private runTail(p: Project, t: number, x: Cross | null): number {
    const i = this.tail(p, t, x)
    if (i < 0 || x?.from.kind !== 'video') return -1
    const el = this.els[i], at = sourceAt(x.from, t - x.from.start), last = at >= x.from.srcDur - 0.05
    if (x.from.reverse || last) { if (!el.paused) el.pause(); this.jump(i, at) }
    else {
      if (!el.seeking && Math.abs(el.currentTime - at) > 0.3 * Math.max(1, x.from.speed)) this.jump(i, at)
      if (el.paused) void el.play().catch(() => {})
    }
    this.paint(i)
    return i
  }

  private wait(t: number) { this.stalled = true; return t }

  /** Mở sẵn cảnh kế ở thẻ còn lại, trừ khi cảnh kế chỉ là phần tiếp theo của cùng video. */
  private prepare(p: Project, i: number, s: VideoScene | null) {
    const n: Scene | undefined = p.scenes[i]
    if (n?.kind !== 'video' || this.scene[1 - this.cur] === n.id) return
    if (s && !transAt(p, i) && !s.reverse && !n.reverse && s.mediaId === n.mediaId && s.speed === n.speed && Math.abs(s.in + s.duration * s.speed - n.in) < 0.002) return
    this.load(1 - this.cur, n, sourceAt(n, 0), p)
  }
}

/** Xem thử toàn màn hình có bộ phát riêng nằm trên bộ phát của khung xem trước; chỉ bộ trên cùng chạy. */
const stack: VideoPlayer[] = []
export const activePlayer = () => stack.at(-1)
