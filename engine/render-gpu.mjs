// Render video Bản đồ 3D bằng Chrome thật có card đồ hoạ (trang engine/trinh-duyet/).
//   node render-gpu.mjs --job <thư mục có spec.json, nằm trong skyreel/> --out video.mp4 [--from 0 --to 5]
//   node render-gpu.mjs --job <thư mục> --soat <thư mục ra> 6 12.5 30     so khung vẽ canvas với khung HTML gốc tại các giây đó
import puppeteer from 'puppeteer-core'
import { createReadStream, createWriteStream, existsSync, mkdirSync, statSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { dirname, extname, join, relative, resolve, sep } from 'node:path'
import { pipeline } from 'node:stream/promises'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const o = {}, times = []
for (let a = process.argv.slice(2), i = 0; i < a.length; i++) a[i].startsWith('--') ? (o[a[i].slice(2)] = a[++i]) : times.push(+a[i])
if (!o.job || !(o.out || o.soat)) { console.log('error cần --job và --out (hoặc --soat)'); process.exit(1) }
const job = resolve(o.job), rel = relative(root, job).split(sep).join('/')
if (rel.startsWith('..') || !existsSync(join(job, 'spec.json'))) { console.log('error --job phải nằm trong skyreel/ và có spec.json'); process.exit(1) }

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.json': 'application/json', '.jpg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.wav': 'audio/wav', '.woff2': 'font/woff2' }
// chỉ phục vụ engine/ và đúng thư mục job, chỉ nghe ở máy này
const open = [join(root, 'engine') + sep, job + sep]
const server = createServer(async (q, s) => {
  try {
    if (q.method === 'PUT' && q.url === '/out' && o.out) { await pipeline(q, createWriteStream(resolve(o.out))); return s.end('ok') }
    const f = resolve(root, '.' + decodeURIComponent(new URL(q.url, 'http://x').pathname))
    if (!open.some((d) => f.startsWith(d)) || !TYPES[extname(f)] || !existsSync(f)) { s.statusCode = 404; return s.end() }
    s.writeHead(200, { 'Content-Type': TYPES[extname(f)], 'Content-Length': statSync(f).size }); createReadStream(f).pipe(s)
  } catch { s.statusCode = 500; s.end() }
})
await new Promise((r) => server.listen(0, '127.0.0.1', r))

const bin = [process.env.CHROME_GPU, 'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', '/usr/bin/google-chrome'].find((p) => p && existsSync(p))
let code = 0, browser
try {
  if (!bin) throw new Error('Không thấy Chrome hoặc Edge (đặt biến CHROME_GPU)')
  browser = await puppeteer.launch({ executablePath: bin, headless: true, protocolTimeout: 0, args: ['--ignore-gpu-blocklist', ...(process.platform === 'win32' ? ['--use-angle=d3d11'] : [])] })
  const p = await browser.newPage()
  p.on('console', (m) => { if (/^(progress|lỗi)/.test(m.text())) console.log(m.text()) })
  await p.setViewport({ width: 1080, height: 1920, deviceScaleFactor: 1 })
  const u = new URLSearchParams({ job: `/${rel}/`, ...(o.from ? { from: o.from } : {}), ...(o.to ? { to: o.to } : {}), ...(o.skip ? { skip: o.skip } : {}), ...(o.soat ? { soat: 1 } : {}) })
  await p.goto(`http://127.0.0.1:${server.address().port}/engine/trinh-duyet/index.html?${u}`)
  await p.waitForFunction(() => window.RESULT || window.FAIL, { timeout: 0, polling: 500 })
  const fail = await p.evaluate(() => window.FAIL); if (fail) throw new Error(fail)
  if (o.soat) {
    mkdirSync(o.soat, { recursive: true })
    await p.evaluate(() => document.getElementById('log').remove())
    for (const t of times) {
      const b64 = await p.evaluate(async (t) => { window.W.seek(t); return window.draw().toDataURL('image/png').split(',')[1] }, t)
      writeFileSync(join(o.soat, `${t.toFixed(2)}-canvas.png`), Buffer.from(b64, 'base64'))
      await p.screenshot({ path: join(o.soat, `${t.toFixed(2)}-html.png`) })
    }
    console.log(`done ${o.soat}`)
  } else {
    await p.evaluate(async () => { const r = await fetch('/out', { method: 'PUT', body: window.OUT }); if (!r.ok) throw new Error('Không ghi được file ra') })
    console.log(JSON.stringify(await p.evaluate(() => window.RESULT))); console.log(`done ${resolve(o.out)}`)
  }
} catch (e) { console.log('error ' + (e?.message || e)); code = 1 } finally { await browser?.close(); server.close(); server.closeAllConnections() }
process.exit(code)
