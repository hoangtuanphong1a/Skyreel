/** Đọc thông tin và khung hình nhỏ của video, nhạc bằng thẻ media của trình duyệt. */
export interface Probe { duration: number; width: number; height: number }

const once = (el: HTMLMediaElement, ev: string, ms = 20000) => new Promise<void>((ok, fail) => {
  const done = (f: () => void) => () => { clearTimeout(timer); el.removeEventListener(ev, good); el.removeEventListener('error', bad); f() }
  const good = done(ok), bad = done(() => fail(new Error('media')))
  const timer = setTimeout(bad, ms)
  el.addEventListener(ev, good); el.addEventListener('error', bad)
})

const open = async (kind: 'video' | 'audio', url: string) => {
  const el = document.createElement(kind)
  el.preload = 'auto'; el.muted = true; el.src = url
  await once(el, 'loadedmetadata')
  return el
}
const close = (el: HTMLMediaElement) => { el.removeAttribute('src'); el.load() }

export async function probe(kind: 'video' | 'audio', url: string): Promise<Probe> {
  const el = await open(kind, url)
  // video quay bằng trình duyệt không ghi độ dài: nhảy tới cuối để trình duyệt tự tính
  if (!Number.isFinite(el.duration)) { const w = once(el, 'seeked'); el.currentTime = 1e7; await w }
  const v = el as HTMLVideoElement
  const r = { duration: Number.isFinite(el.duration) ? el.duration : el.currentTime, width: v.videoWidth ?? 0, height: v.videoHeight ?? 0 }
  close(el)
  if (!(r.duration > 0) || (kind === 'video' && !r.width)) throw new Error('media')
  return r
}

/** Vài khung hình rải đều, vẽ lên clip video ở timeline. */
export async function thumbs(url: string, duration: number, n = Math.min(16, Math.max(3, Math.ceil(duration / 2))), height = 96): Promise<string[]> {
  const v = (await open('video', url)) as HTMLVideoElement
  const cv = document.createElement('canvas')
  cv.height = height; cv.width = Math.max(1, Math.round((cv.height * v.videoWidth) / v.videoHeight))
  const g = cv.getContext('2d'), out: string[] = []
  try {
    for (let i = 0; g && i < n; i++) {
      const w = once(v, 'seeked')
      v.currentTime = ((i + 0.5) / n) * duration
      await w
      g.drawImage(v, 0, 0, cv.width, cv.height)
      out.push(cv.toDataURL('image/jpeg', 0.6))
    }
  } finally { close(v) }
  return out
}
