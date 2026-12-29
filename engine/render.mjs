// Renderer SkyReel: spec.json -> MP4 dọc 1080x1920.
// Chạy: node render.mjs --spec <đường dẫn spec.json> --out <file.mp4> [--from giây] [--to giây] [--fps 30]
// In ra stdout các dòng máy đọc được: "progress <i> <n>", "done <file>", "error <thông điệp>".
// Đường dẫn ảnh trong spec tính tương đối theo thư mục chứa spec.json.
import puppeteer from 'puppeteer-core'
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync } from 'node:fs'
import { homedir } from 'node:os'
import { dirname, isAbsolute, join, resolve } from 'node:path'
import { pathToFileURL, fileURLToPath } from 'node:url'
import { spawnSync } from 'node:child_process'

const here = dirname(fileURLToPath(import.meta.url))

function args() {
  const a = process.argv.slice(2), o = {}
  for (let i = 0; i < a.length; i += 2) o[a[i].replace(/^--/, '')] = a[i + 1]
  if (!o.spec || !o.out) { console.log('error thiếu --spec hoặc --out'); process.exit(2) }
  return o
}

export function chrome() {
  if (process.env.CHROME) return process.env.CHROME
  const base = join(homedir(), '.cache', 'puppeteer', 'chrome-headless-shell')
  for (const v of readdirSync(base).sort().reverse())
    for (const inner of readdirSync(join(base, v))) {
      const bin = join(base, v, inner, process.platform === 'win32' ? 'chrome-headless-shell.exe' : 'chrome-headless-shell')
      if (existsSync(bin)) return bin
    }
  throw new Error('Không thấy chrome-headless-shell (đặt biến CHROME)')
}

/** Đổi mọi đường dẫn ảnh trong spec thành file:// URL tuyệt đối. */
export function resolveAssets(spec, baseDir) {
  const url = (p) => (!p || /^(https?|file|data):/.test(p) ? p : pathToFileURL(isAbsolute(p) ? p : resolve(baseDir, p)).href)
  const s = structuredClone(spec)
  if (s.hero?.img) s.hero.img = url(s.hero.img)
  if (s.hero?.fg) s.hero.fg = url(s.hero.fg)
  if (s.hero?.depth) s.hero.depth = url(s.hero.depth)
  if (s.plan?.img) s.plan.img = url(s.plan.img)
  if (s.plan?.floor) s.plan.floor = url(s.plan.floor)
  for (const ph of s.photos || []) if (ph.img) ph.img = url(ph.img)
  for (const r of s.rooms || []) { if (r.img) r.img = url(r.img); if (r.depth) r.depth = url(r.depth) }
  for (const l of s.place?.stills?.levels || []) l.img = url(l.img)
  if (s.map) for (const k in s.map) if (typeof s.map[k] === 'string') s.map[k] = url(s.map[k])
  for (const f of [s.place?.frames, s.frames]) {
    if (!f?.pattern) continue
    // pattern dạng "frames/f%04d.png": giữ %04d, chỉ đổi phần thư mục
    const abs = isAbsolute(f.pattern) ? f.pattern : resolve(baseDir, f.pattern)
    f.pattern = pathToFileURL(abs).href.replace('%2504d', '%04d')
  }
  return s
}

// spec.phongCach = tên file trong engine/phong-cach/: lấy kiểu video và biến CSS đã lưu từ video mẫu.
// Giá trị ghi thẳng trong spec luôn thắng giá trị của phong cách.
export function withPreset(spec) {
  if (!spec.phongCach) return spec
  const f = join(here, 'phong-cach', spec.phongCach + '.json')
  if (!existsSync(f)) throw new Error(`Không có phong cách "${spec.phongCach}"`)
  const p = JSON.parse(readFileSync(f, 'utf8'))
  return { ...spec, style: spec.style || p.kieu, css: { ...(p.chu || {}), ...(spec.css || {}) } }
}

async function main() {
  const o = args()
  const specPath = resolve(o.spec)
  const spec = withPreset(JSON.parse(readFileSync(specPath, 'utf8')))
  const style = spec.style || 'can-ho'
  const page0 = join(here, 'styles', style, 'compose.html')
  if (!existsSync(page0)) throw new Error(`Không có kiểu video "${style}"`)
  const FPS = +(o.fps || spec.fps || 30)
  const out = resolve(o.out)
  const frames = out.replace(/\.mp4$/i, '') + '.frames'

  const browser = await puppeteer.launch({ executablePath: chrome(), args: ['--allow-file-access-from-files', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--enable-webgl'] })
  try {
    const page = await browser.newPage()
    await page.setViewport({ width: spec.w || 1080, height: spec.h || 1920, deviceScaleFactor: 1 })
    await page.evaluateOnNewDocument((s) => { window.SPEC = s }, resolveAssets(spec, dirname(specPath)))
    await page.goto(pathToFileURL(page0).href, { waitUntil: 'networkidle0', timeout: 120000 })
    await page.evaluate(() => document.fonts.ready)
    // kiểu video nặng (3D) đặt READY = false lúc đầu rồi true khi dựng xong cảnh
    await page.waitForFunction(() => window.READY !== false, { timeout: 300000 })

    const END = await page.evaluate(() => window.END)
    const from = +(o.from || 0), to = Math.min(+(o.to || END), END)
    mkdirSync(frames, { recursive: true })
    for (const f of readdirSync(frames)) rmSync(join(frames, f), { force: true })

    const n0 = Math.round(from * FPS), n1 = Math.round(to * FPS), n = n1 - n0
    const decode = () => page.evaluate(() => Promise.all([...document.images].map((im) => (im.complete ? im.decode().catch(() => {}) : new Promise((r) => { im.onload = im.onerror = r })))))
    for (let i = n0; i < n1; i++) {
      await page.evaluate((t) => window.seek(t), i / FPS)
      // tua lại sau khi ảnh giải mã: lần đầu ảnh chưa có kích thước thật nên place() chưa căn được (trang không có <img> thì bỏ qua, nhanh gấp đôi)
      if (await page.evaluate(() => document.images.length)) { await decode(); await page.evaluate((t) => window.seek(t), i / FPS) }
      await page.screenshot({ path: join(frames, `f${String(i - n0).padStart(4, '0')}.png`) })
      if ((i - n0) % 15 === 0 || i === n1 - 1) console.log(`progress ${i - n0 + 1} ${n}`)
    }
  } finally {
    await browser.close()
  }

  // spec.audio: file tiếng cạnh spec.json, cắt đúng đoạn --from/--to
  const audio = spec.audio && !o.mute ? ['-ss', String(+(o.from || 0)), '-i', resolve(dirname(specPath), spec.audio), '-c:a', 'aac', '-b:a', '192k', '-shortest'] : []
  const r = spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(FPS), '-i', join(frames, 'f%04d.png'), ...audio,
    '-c:v', 'libx264', '-crf', '18', '-preset', 'medium', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', out], { stdio: ['ignore', 'ignore', 'inherit'] })
  if (r.status !== 0) throw new Error('ffmpeg lỗi ' + r.status)
  if (!o.keep) rmSync(frames, { recursive: true, force: true })
  console.log(`done ${out}`)
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((e) => { console.log('error ' + (e?.message || e)); process.exit(1) })
}
