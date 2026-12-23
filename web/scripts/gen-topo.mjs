// Sinh vân đường đồng mức (topographic) dạng ô lặp liền mạch: public/patterns/topo.svg
// Cách làm: trường độ cao tuần hoàn (tổng sóng sin tần số nguyên + uốn miền) -> marching squares -> nối đoạn -> làm mượt Chaikin.
// Chạy lại: node scripts/gen-topo.mjs [seed]
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const SIZE = 800 // cạnh ô (px)
const N = 160 // số ô lưới mỗi cạnh
const LEVELS = 26 // số đường đồng mức
const INDEX_EVERY = 5 // mỗi 5 đường có 1 đường đậm
const seed = Number(process.argv[2] ?? 7)

let s = seed >>> 0
const rand = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32)

// sóng tuần hoàn theo ô: tần số nguyên nên f(x+1,y)=f(x,y)
function waves(count, maxF, amp) {
  return Array.from({ length: count }, () => {
    let kx = 0, ky = 0
    while (kx === 0 && ky === 0) { kx = Math.round((rand() * 2 - 1) * maxF); ky = Math.round((rand() * 2 - 1) * maxF) }
    const k = Math.hypot(kx, ky)
    return { kx, ky, ph: rand() * Math.PI * 2, a: amp / k ** 1.1 }
  })
}
const sum = (ws, u, v) => ws.reduce((m, w) => m + w.a * Math.sin(2 * Math.PI * (w.kx * u + w.ky * v) + w.ph), 0)
const base = waves(16, 4, 1)
const warpX = waves(8, 3, 0.05)
const warpY = waves(8, 3, 0.05)
const field = (u, v) => sum(base, u + sum(warpX, u, v), v + sum(warpY, u, v))

// lưới (N+1)x(N+1); hàng/cột cuối bằng hàng/cột đầu nên ô ghép liền
const g = []
let lo = Infinity, hi = -Infinity
for (let j = 0; j <= N; j++) {
  g.push([])
  for (let i = 0; i <= N; i++) {
    const val = field((i % N) / N, (j % N) / N)
    g[j].push(val); lo = Math.min(lo, val); hi = Math.max(hi, val)
  }
}

const step = SIZE / N
const key = (p) => `${p[0].toFixed(3)},${p[1].toFixed(3)}`

function contour(level) {
  const segs = []
  const lerp = (a, b) => (level - a) / (b - a)
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const a = g[j][i], b = g[j][i + 1], c = g[j + 1][i + 1], d = g[j + 1][i]
    const pts = []
    const x = i * step, y = j * step
    if ((a < level) !== (b < level)) pts.push([x + lerp(a, b) * step, y])
    if ((b < level) !== (c < level)) pts.push([x + step, y + lerp(b, c) * step])
    if ((d < level) !== (c < level)) pts.push([x + lerp(d, c) * step, y + step])
    if ((a < level) !== (d < level)) pts.push([x, y + lerp(a, d) * step])
    if (pts.length === 2) segs.push(pts)
    else if (pts.length === 4) { segs.push([pts[0], pts[1]]); segs.push([pts[2], pts[3]]) }
  }
  // nối đoạn thành đường
  const ends = new Map()
  segs.forEach((sg, idx) => sg.forEach((p) => { const k = key(p); (ends.get(k) ?? ends.set(k, []).get(k)).push(idx) }))
  const used = new Uint8Array(segs.length)
  const lines = []
  for (let st = 0; st < segs.length; st++) {
    if (used[st]) continue
    used[st] = 1
    const line = [...segs[st]]
    for (const dir of [1, 0]) {
      for (;;) {
        const tip = dir ? line[line.length - 1] : line[0]
        const nxt = (ends.get(key(tip)) ?? []).find((n) => !used[n])
        if (nxt === undefined) break
        used[nxt] = 1
        const [p, q] = segs[nxt]
        const other = key(p) === key(tip) ? q : p
        dir ? line.push(other) : line.unshift(other)
      }
    }
    lines.push(line)
  }
  return lines
}

// Chaikin: đường hở giữ nguyên 2 đầu (để ghép ô không lệch), đường kín làm mượt hết
function chaikin(pts, rounds = 2) {
  const closed = pts.length > 3 && key(pts[0]) === key(pts[pts.length - 1])
  let p = closed ? pts.slice(0, -1) : pts
  for (let r = 0; r < rounds; r++) {
    const out = closed ? [] : [p[0]]
    const n = closed ? p.length : p.length - 1
    for (let i = 0; i < n; i++) {
      const a = p[i], b = p[(i + 1) % p.length]
      out.push([a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25], [a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75])
    }
    if (!closed) out.push(p[p.length - 1])
    p = out
  }
  return closed ? [...p, p[0]] : p
}

// Ramer–Douglas–Peucker: bỏ điểm gần như thẳng hàng để file nhẹ, giữ 2 đầu
function rdp(pts, eps = 0.35) {
  if (pts.length < 3) return pts
  const [a, b] = [pts[0], pts[pts.length - 1]]
  const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy) || 1
  let idx = 0, max = 0
  for (let i = 1; i < pts.length - 1; i++) {
    const d = len > 1e-9 && (dx || dy) ? Math.abs(dy * pts[i][0] - dx * pts[i][1] + b[0] * a[1] - b[1] * a[0]) / len : Math.hypot(pts[i][0] - a[0], pts[i][1] - a[1])
    if (d > max) { max = d; idx = i }
  }
  if (max <= eps) return [a, b]
  return [...rdp(pts.slice(0, idx + 1), eps).slice(0, -1), ...rdp(pts.slice(idx), eps)]
}

const toPath = (pts) => 'M' + pts.map((q) => `${q[0].toFixed(1)} ${q[1].toFixed(1)}`).join('L') + (key(pts[0]) === key(pts[pts.length - 1]) ? 'Z' : '')

const thin = [], bold = []
for (let l = 1; l < LEVELS; l++) {
  const level = lo + ((hi - lo) * l) / LEVELS
  for (const line of contour(level)) {
    if (line.length < 8) continue // bỏ đốm quá nhỏ
    ;(l % INDEX_EVERY === 0 ? bold : thin).push(toPath(rdp(chaikin(line))))
  }
}

// nét màu sky (#90e0ef) mờ nhẹ, dùng làm ảnh nền trên nền tối
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${SIZE}" height="${SIZE}" viewBox="0 0 ${SIZE} ${SIZE}" fill="none" stroke="#90e0ef" stroke-linecap="round" stroke-linejoin="round">
<path stroke-opacity=".08" stroke-width="1" d="${thin.join('')}"/>
<path stroke-opacity=".26" stroke-width="1.6" d="${bold.join('')}"/>
</svg>
`
const out = join(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'patterns', 'topo.svg')
mkdirSync(dirname(out), { recursive: true })
writeFileSync(out, svg)
console.log(`topo.svg: ${thin.length} đường mảnh, ${bold.length} đường đậm, ${(svg.length / 1024).toFixed(0)} KB`)
