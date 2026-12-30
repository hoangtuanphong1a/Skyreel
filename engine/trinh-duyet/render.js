/**
 * Render video Bản đồ 3D trong trình duyệt bằng card đồ hoạ: tua từng khung, vẽ chữ lên canvas,
 * mã hoá H.264 + AAC bằng WebCodecs, đóng gói mp4. Dùng chung cho index.html (render-gpu.mjs) và web.
 */
import { mp4 } from './mp4.js'
import { layer } from './ve-chu.js'

const W = 1080, H = 1920
const VIDEO = { codec: 'avc1.640028', width: W, height: H, bitrate: 12e6, avc: { format: 'avc' } }
const AUDIO = { codec: 'mp4a.40.2', sampleRate: 48000, bitrate: 192000 }

/** Nhường luồng chính. Không dùng setTimeout: tab chạy nền bị trình duyệt hãm còn 1 lần mỗi giây. */
const pause = () => new Promise((r) => { const c = new MessageChannel(); c.port1.onmessage = () => { c.port1.close(); r() }; c.port2.postMessage(0) })
const gpuName = (gl) => { const d = gl.getExtension('WEBGL_debug_renderer_info'); return String(gl.getParameter(d ? d.UNMASKED_RENDERER_WEBGL : gl.RENDERER)) }

async function videoConfig(fps) {
  for (const hardwareAcceleration of ['prefer-hardware', 'no-preference']) {
    const c = { ...VIDEO, framerate: fps, hardwareAcceleration }
    if ((await VideoEncoder.isConfigSupported(c)).supported) return c
  }
  return null
}

/** Máy này tự render được không: 'ok', 'browser' (thiếu bộ mã hoá H.264/AAC) hoặc 'gpu' (WebGL chạy bằng CPU, quá chậm). */
export async function check() {
  try {
    if (typeof VideoEncoder === 'undefined' || typeof AudioEncoder === 'undefined') return 'browser'
    if (!(await videoConfig(30)) || !(await AudioEncoder.isConfigSupported({ ...AUDIO, numberOfChannels: 2 })).supported) return 'browser'
    const gl = document.createElement('canvas').getContext('webgl2')
    if (!gl) return 'gpu'
    const name = gpuName(gl); gl.getExtension('WEBGL_lose_context')?.loseContext()
    return /swiftshader|llvmpipe|softpipe|basic render|software/i.test(name) ? 'gpu' : 'ok'
  } catch { return 'browser' }
}

/** Mở khuôn trong iframe cùng nguồn. spec đã có URL đầy đủ; template = thư mục chứa compose.html, kết thúc bằng "/". */
export async function open({ spec, template, host = document.body, style, signal }) {
  const res = await fetch(template + 'compose.html', { signal }); if (!res.ok) throw new Error('Không tải được khuôn hình')
  const html = (await res.text()).replace(/<head>/, () => `<head><base href="${template}"><script>addEventListener('error',(e)=>{window.FAIL=e.message||'lỗi nạp'});addEventListener('unhandledrejection',()=>{window.FAIL='lỗi nạp dữ liệu'});window.SPEC=${JSON.stringify(spec).replace(/</g, '\\u003c')}</script>`)
  const f = document.createElement('iframe'); f.srcdoc = html; f.tabIndex = -1; f.setAttribute('aria-hidden', 'true')
  // phải có kích thước thật (đọc offsetWidth của nhãn) nên không dùng display:none
  f.style.cssText = style ?? `position:fixed;left:0;top:0;width:${W}px;height:${H}px;border:0;opacity:0;pointer-events:none;z-index:-1`
  const close = () => { try { f.contentDocument?.getElementById('gl')?.getContext('webgl2')?.getExtension('WEBGL_lose_context')?.loseContext() } catch { /* cảnh chưa nạp */ } f.remove() }
  try {
    await new Promise((r) => { f.onload = r; host.append(f) })
    const w = f.contentWindow, stop = performance.now() + 180000
    while (w.READY !== true) {
      signal?.throwIfAborted()
      if (w.FAIL) throw new Error('Không dựng được cảnh: ' + w.FAIL)
      if (performance.now() > stop) throw new Error('Nạp cảnh quá 3 phút')
      await new Promise((r) => setTimeout(r, 50))
    }
    await w.document.fonts.ready
    await Promise.all([...w.document.images].map((i) => i.decode()))
    return { w, close }
  } catch (e) { close(); throw e }
}

/** Tiếng -> gói AAC. Bộ mã hoá thêm mẫu đệm ở đầu: ghi vào skip để trình phát bỏ qua. */
async function sound(bytes, from, to, skip) {
  const rate = AUDIO.sampleRate, buf = await new OfflineAudioContext(1, 1, rate).decodeAudioData(bytes)
  const ch = buf.numberOfChannels, n = Math.round((to - from) * rate), a = Math.round(from * rate), cfg = { ...AUDIO, numberOfChannels: ch }
  if (!(await AudioEncoder.isConfigSupported(cfg)).supported) throw new Error('Trình duyệt không mã hoá được tiếng AAC')
  const samples = []; let description, fail
  const enc = new AudioEncoder({ error: (e) => { fail = e }, output: (c, m) => { if (m?.decoderConfig?.description) description = new Uint8Array(m.decoderConfig.description.slice(0)); const d = new Uint8Array(c.byteLength); c.copyTo(d); samples.push({ data: d, dur: 1024 }) } })
  enc.configure(cfg)
  for (let i = 0; i < n; i += 4800) {
    const m = Math.min(4800, n - i), data = new Float32Array(m * ch)
    for (let c = 0; c < ch; c++) data.set(buf.getChannelData(c).subarray(a + i, a + i + m), c * m)
    const d = new AudioData({ format: 'f32-planar', sampleRate: rate, numberOfFrames: m, numberOfChannels: ch, timestamp: Math.round(i / rate * 1e6), data }); enc.encode(d); d.close()
  }
  await enc.flush(); enc.close(); if (fail) throw fail
  return { kind: 'audio', channels: ch, bitrate: AUDIO.bitrate, timescale: rate, description, samples, skip, play: n }
}

/**
 * Render từ giây from tới to. audio = ArrayBuffer của file tiếng (không có thì video câm).
 * onProgress(i, n, canvas): canvas là khung vừa vẽ. signal: huỷ giữa chừng. Trả { blob, stats }.
 */
export async function render({ spec, template, audio, from = 0, to = Infinity, skip = 0, host, signal, onProgress }) {
  const t0 = performance.now(), { w, close } = await open({ spec, template, host, signal })
  let enc
  try {
    const FPS = spec.fps || 30, end = Math.min(to, w.END), n0 = Math.round(from * FPS), n = Math.round(end * FPS) - n0
    const draw = layer(w), glc = w.document.getElementById('gl'), samples = []
    const stats = { gpu: gpuName(glc.getContext('webgl2')), loadMs: Math.round(performance.now() - t0), frames: n, slow: [] }
    let description, fail, last = -1
    glc.addEventListener('webglcontextlost', () => { fail = new Error('Card đồ hoạ bị ngắt giữa chừng') })
    const cfg = await videoConfig(FPS); if (!cfg) throw new Error('Trình duyệt không mã hoá được H.264 1080x1920')
    enc = new VideoEncoder({ error: (e) => { fail = e }, output: (c, m) => {
      if (m?.decoderConfig?.description) description = new Uint8Array(m.decoderConfig.description.slice(0))
      if (c.timestamp <= last) fail = new Error('Bộ mã hoá trả khung không theo thứ tự'); last = c.timestamp
      const d = new Uint8Array(c.byteLength); c.copyTo(d); samples.push({ data: d, dur: 1, key: c.type === 'key' }) } })
    enc.configure(cfg)
    const t1 = performance.now(); let mark = t1
    for (let i = 0; i < n; i++) {
      if (fail) throw fail
      w.seek((n0 + i) / FPS)
      const cv = draw(), f = new VideoFrame(cv, { timestamp: Math.round(i * 1e6 / FPS), duration: Math.round(1e6 / FPS) })
      enc.encode(f, { keyFrame: i % (FPS * 2) === 0 }); f.close()
      while (enc.encodeQueueSize > 3 && !fail) await pause()
      if ((i + 1) % (FPS * 5) === 0) { const now = performance.now(); stats.slow.push(+((FPS * 5) / (now - mark) * 1000).toFixed(1)); mark = now }
      if (i % 5 === 0 || i === n - 1) { onProgress?.(i + 1, n, cv); await pause(); signal?.throwIfAborted() }
    }
    await enc.flush(); if (fail) throw fail
    if (samples.length !== n) throw new Error(`Thiếu khung: ${samples.length}/${n}`)
    stats.renderMs = Math.round(performance.now() - t1)
    const t2 = performance.now(), tracks = [{ kind: 'video', width: W, height: H, timescale: FPS, description, samples }]
    if (audio) tracks.push(await sound(audio, from, end, skip))
    signal?.throwIfAborted()
    const blob = new Blob(mp4(tracks), { type: 'video/mp4' })
    stats.audioMs = Math.round(performance.now() - t2); stats.bytes = blob.size
    return { blob, stats }
  } finally { if (enc && enc.state !== 'closed') enc.close(); close() }
}
