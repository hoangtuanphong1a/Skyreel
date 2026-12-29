// Phần chung của kiểu phoi-canh: tải ảnh, máy quay trên ảnh phẳng, nhoè chuyển động, chữ.
const W = 1920, H = 1080, $c = document.getElementById('c'), g = $c.getContext('2d'), ui = document.getElementById('ui'), M = SPEC.map
window.END = SPEC.end
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, f) => a + (b - a) * f
const ease = (x) => { x = cl(x); return x * x * (3 - 2 * x) }, out = (x) => 1 - (1 - cl(x)) ** 3, inn = (x) => cl(x) ** 3, io = (x) => { x = cl(x); return x < .5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2 }
/** Giá trị theo mốc thời gian: kf(t, [[t0, v0], [t1, v1]...]), v là số hoặc mảng số. */
const kf = (t, k, e = ease) => { if (t <= k[0][0]) return k[0][1]; for (let i = 1; i < k.length; i++) if (t <= k[i][0]) { const f = e((t - k[i - 1][0]) / (k[i][0] - k[i - 1][0])), a = k[i - 1][1], b = k[i][1]; return Array.isArray(a) ? a.map((v, j) => mix(v, b[j], f)) : mix(a, b, f) } return k.at(-1)[1] }
const load = (u) => new Promise((r, j) => { const i = new Image(); i.onload = () => r(i); i.onerror = () => j(new Error('thiếu ảnh ' + u)); i.src = u })
const kho = new Map()
/** Khung thứ i (số thực) của đoạn quay, trộn hai khung kề nhau cho mượt. */
async function clip(ten, i) {
  const n = SPEC.clips[ten], a = cl(Math.floor(i), 0, n - 1), b = Math.min(n - 1, a + 1), f = cl(i - a), get = async (q) => { const u = `${M.clip}/${ten}/${String(q).padStart(4, '0')}.jpg`; if (!kho.has(u)) { if (kho.size > 12) kho.delete(kho.keys().next().value); kho.set(u, load(u)) } return kho.get(u) }
  return { a: await get(a), b: await get(b), f }
}
/** Vẽ ảnh phủ kín khung: tâm nhìn (x, y) từ 0 tới 1, z là độ phóng. */
function phu(im, x = .5, y = .5, z = 1, al = 1) {
  const w = im.naturalWidth || im.width, h = im.naturalHeight || im.height, s = Math.max(W / w, H / h) * z, dw = w * s, dh = h * s
  g.globalAlpha = al; g.drawImage(im, cl(W / 2 - x * dw, W - dw, 0), cl(H / 2 - y * dh, H - dh, 0), dw, dh); g.globalAlpha = 1
}
const phuClip = (c, x, y, z, al = 1) => { phu(c.a, x, y, z, al); if (c.f > .02) phu(c.b, x, y, z, al * c.f) }
/** Nhoè chuyển động thật: vẽ nhiều lần trong lúc màn trập mở rồi cộng trung bình. */
function nhoe(t, ve, n = 8, shutter = .6 / 30) { for (let i = 0; i < n; i++) { g.save(); g.globalAlpha = 1; ve(t + shutter * (i / n - .5), 1 / (i + 1)); g.restore() } }
const el = (css, html = '', cls = '', p = ui) => { const e = document.createElement('div'); e.className = 'a ' + cls; e.style.cssText = css; e.innerHTML = html; p.append(e); return e }
/** Hiện dần rồi tắt dần; dy là quãng trượt. */
const hien = (e, t, a, b = 99, dy = 26, d = .55) => { const v = out((t - a) / d) * (1 - ease((t - b) / .35)); e.style.opacity = v; e.style.visibility = v < .004 ? 'hidden' : ''; e.style.transform = `translateY(${(1 - out((t - a) / d)) * dy}px)` }
function toi(v, tren = 0) { g.fillStyle = `rgba(6,10,16,${v})`; g.fillRect(0, 0, W, H); if (tren) { const q = g.createLinearGradient(0, H * .45, 0, H); q.addColorStop(0, 'rgba(6,10,16,0)'); q.addColorStop(1, `rgba(6,10,16,${tren})`); g.fillStyle = q; g.fillRect(0, 0, W, H) } }
