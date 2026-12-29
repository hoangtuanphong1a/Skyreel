// Chụp ảnh tĩnh ở vài mốc để duyệt trước khi render cả video.
// Chạy: node anh-tinh.mjs --spec <spec.json> --out <thư mục> <mốc> <mốc> ...
// Mốc là giây (12.5) hoặc theo lời đọc như trong spec (sala, sala.2, sala.2+1.5).
// Ra: từng ảnh .jpg và sheet.jpg ghép tất cả (cần ffmpeg).
import puppeteer from 'puppeteer-core'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { spawnSync } from 'node:child_process'
import { chrome, resolveAssets } from './render.mjs'

const o = {}, marks = []
const a = process.argv.slice(2)
for (let i = 0; i < a.length; i++) a[i].startsWith('--') ? (o[a[i].slice(2)] = a[++i]) : marks.push(a[i])
if (!o.spec || !o.out || !marks.length) { console.log('error cần --spec, --out và ít nhất một mốc'); process.exit(2) }

const specPath = resolve(o.spec), spec = JSON.parse(readFileSync(specPath, 'utf8')), out = resolve(o.out)
const giay = (m) => {
  if (!isNaN(+m)) return +m
  const k = m.match(/^([\w-]+?)(?:\.(\d+))?([+-][\d.]+)?$/), s = k && (spec.sections || []).find((x) => x.id === k[1])
  if (!s || (k[2] && !s.lines[k[2] - 1])) throw new Error(`Không hiểu mốc "${m}"`)
  return (k[2] ? s.lines[k[2] - 1].from : s.start) + +(k[3] || 0)
}
const times = marks.map(giay).sort((x, y) => x - y)

mkdirSync(out, { recursive: true })
const browser = await puppeteer.launch({ executablePath: chrome(), protocolTimeout: 300000, args: ['--allow-file-access-from-files', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--enable-webgl'] })
const files = []
try {
  const page = await browser.newPage()
  page.on('console', (m) => /error/i.test(m.text()) && console.log(m.text().slice(0, 1500))); page.on('pageerror', (e) => console.log('error', e.message))
  await page.setViewport({ width: spec.w || 1080, height: spec.h || 1920, deviceScaleFactor: 1 })
  await page.evaluateOnNewDocument((s) => { window.SPEC = s }, resolveAssets(spec, dirname(specPath)))
  await page.goto(pathToFileURL(join(dirname(fileURLToPath(import.meta.url)), 'styles', spec.style || 'can-ho', 'compose.html')).href, { waitUntil: 'networkidle0', timeout: 200000 })
  await page.evaluate(() => document.fonts.ready)
  await page.waitForFunction(() => window.READY !== false, { timeout: 300000 })
  for (const t of times) {
    await page.evaluate((v) => window.seek(v), t)
    const f = join(out, `${t.toFixed(2).padStart(6, '0')}.jpg`)
    await page.screenshot({ path: f, type: 'jpeg', quality: 88 })
    files.push(f); console.log(f)
  }
} finally { await browser.close() }

const cols = Math.min(4, files.length), list = join(out, 'sheet.txt')
writeFileSync(list, files.map((f) => `file '${f.replaceAll('\\', '/')}'\nduration 1`).join('\n'))
const r = spawnSync('ffmpeg', ['-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', list, '-vf', `scale=480:-1,tile=${cols}x${Math.ceil(files.length / cols)}`, '-frames:v', '1', join(out, 'sheet.jpg')], { stdio: 'inherit' })
console.log(r.status === 0 ? `done ${join(out, 'sheet.jpg')}` : 'error không ghép được sheet.jpg, xem từng ảnh')
