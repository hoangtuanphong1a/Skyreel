// Phần dùng chung của kiểu "ban-do-nghe-thuat": dữ liệu bản đồ, mặt nạ nước, khối nhà, chữ, ánh sáng.
// Toạ độ: x là mét về phía đông, n là mét về phía bắc. Trong 3D: x phải, y lên, z = -n.
import * as T from '../ve-tinh/vendor/three.module.js'
export { T }
export const SPEC = window.SPEC, END = window.END = SPEC.end
document.body.classList.add(SPEC.canh)
export const $ = (id) => document.getElementById(id)
export const el = (tag, cls, parent, html = '') => { const e = document.createElement(tag); if (cls) e.className = cls; e.innerHTML = html; parent.append(e); return e }
export const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, k) => a + (b - a) * k
export const ease = (x) => { x = cl(x); return x * x * (3 - 2 * x) }, out = (x) => 1 - (1 - cl(x)) ** 3
export const back = (x) => { x = cl(x) - 1; return 1 + 2.5 * x * x * x + 1.5 * x * x }
export const seed = (s) => () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646
export const V = (value) => ({ value })
/** đường cong đơn điệu qua các mốc [t, giá trị]: không khựng, không vọt quá */
export function curve(ks) {
  const n = ks.length, x = ks.map((k) => k[0]), y = ks.map((k) => k[1]), d = [], m = []
  for (let i = 0; i < n - 1; i++) d[i] = (y[i + 1] - y[i]) / (x[i + 1] - x[i])
  for (let i = 0; i < n; i++) m[i] = i === 0 ? d[0] * .6 : i === n - 1 ? d[n - 2] * .3 : d[i - 1] * d[i] <= 0 ? 0 : 2 / (1 / d[i - 1] + 1 / d[i])
  return (t) => {
    if (t <= x[0]) return y[0]; if (t >= x[n - 1]) return y[n - 1]
    let i = 0; while (t > x[i + 1]) i++
    const h = x[i + 1] - x[i], s = (t - x[i]) / h, s2 = s * s, s3 = s2 * s
    return (2 * s3 - 3 * s2 + 1) * y[i] + (s3 - 2 * s2 + s) * h * m[i] + (-2 * s3 + 3 * s2) * y[i + 1] + (s3 - s2) * h * m[i + 1]
  }
}
export const loadImg = (src) => new Promise((r, j) => { const i = new Image(); i.onload = () => r(i); i.onerror = () => j(new Error('Không mở được ' + src)); i.src = src })
await new Promise((r, j) => { const s = document.createElement('script'); s.src = SPEC.map.data; s.onload = r; s.onerror = j; document.head.append(s) })
export const C = window.CITY, [BX0, BN0, BX1, BN1] = C.satBounds
await Promise.all(['600 40px BVP', '800 40px BVP'].map((f) => document.fonts.load(f, 'Đà Nẵng ộ')))
export const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c }

// ---------- mặt nạ nước, đã vá chỗ cây cầu cắt ngang sông ----------
const NW = 1024
export const nuoc = await (async () => {
  const c = canvas(NW, NW), g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(await loadImg(SPEC.map.nuoc), 0, 0, NW, NW)
  const p = g.getImageData(0, 0, NW, NW).data; let a = new Uint8Array(NW * NW); for (let i = 0; i < a.length; i++) a[i] = p[i * 4] > 110 ? 1 : 0
  const loc = (s, r, lon) => { let q = s; for (const st of [1, NW]) { const o = new Uint8Array(q.length); for (let y = 0; y < NW; y++) for (let x = 0; x < NW; x++) { const u = st === 1 ? x : y, i = y * NW + x; let v = lon ? 0 : 1; for (let k = -r; k <= r; k++) { const w = u + k; if (w < 0 || w >= NW) continue; const z = q[i + k * st]; if (lon ? z : !z) { v = lon ? 1 : 0; break } } o[i] = v } q = o } return q }
  a = loc(loc(a, 3, true), 3, false); return a
})()
export const laNuoc = (x, n) => { const i = Math.round((x - BX0) / (BX1 - BX0) * (NW - 1)), j = Math.round((BN1 - n) / (BN1 - BN0) * (NW - 1)); return i >= 0 && j >= 0 && i < NW && j < NW && nuoc[j * NW + i] === 1 }
/** ảnh một màu, phần nước đặc và phần đất trong suốt, cho khung [x0, n0, x1, n1] */
export function nuocCanvas([x0, n0, x1, n1], w, h, mau) {
  const s = canvas(NW, NW), sg = s.getContext('2d'), d = sg.createImageData(NW, NW); for (let i = 0; i < nuoc.length; i++) { const v = nuoc[i] * 255; d.data.set([v, v, v, 255], i * 4) } sg.putImageData(d, 0, 0)
  const c = canvas(w, h), g = c.getContext('2d', { willReadFrequently: true }), kx = NW / (BX1 - BX0), ky = NW / (BN1 - BN0); g.imageSmoothingQuality = 'high'
  g.filter = `blur(${(w / (x1 - x0) * 9).toFixed(1)}px)`; g.drawImage(s, (x0 - BX0) * kx, (BN1 - n1) * ky, (x1 - x0) * kx, (n1 - n0) * ky, 0, 0, w, h)
  const m = new T.Color(mau), q = g.getImageData(0, 0, w, h), p = q.data, R = m.clone().convertLinearToSRGB(), a = [R.r * 255, R.g * 255, R.b * 255]
  for (let i = 0; i < p.length; i += 4) { const v = cl((p[i] - 112) / 32); p[i] = a[0]; p[i + 1] = a[1]; p[i + 2] = a[2]; p[i + 3] = v * 255 }
  g.putImageData(q, 0, 0); return c
}
export const RW = { motorway: 20, trunk: 20, primary: 19, secondary: 16, tertiary: 11, residential: 7, unclassified: 7, living_street: 6 }
export const ROADS = C.r.filter((q) => RW[q[0]] && q[2].length > 1).sort((a, b) => RW[a[0]] - RW[b[0]])
export const GREEN = C.lu.filter((q) => /park|grass|garden|pitch|golf|recreation|cemetery/.test(q[0]))
export const duong = (g, p, X, Y, dong) => { g.beginPath(); p.forEach((q, i) => g[i ? 'lineTo' : 'moveTo'](X(q[0]), Y(q[1]))); if (dong) g.closePath() }

// ---------- nhà ----------
/** danh sách nhà trong khung: {h, ring (ngược chiều kim đồng hồ, mở), x, n, area} */
export function nha([x0, n0, x1, n1], min = 50) {
  const o = []
  for (const [h, , r0] of C.b) {
    if (r0[0][0] < x0 || r0[0][0] > x1 || r0[0][1] < n0 || r0[0][1] > n1) continue
    let ring = r0.slice(); const l = ring.length - 1; if (ring[0][0] === ring[l][0] && ring[0][1] === ring[l][1]) ring.pop(); if (ring.length < 3) continue
    let a = 0, x = 0, n = 0; ring.forEach((p, i) => { const q = ring[(i + 1) % ring.length]; a += p[0] * q[1] - q[0] * p[1]; x += p[0]; n += p[1] }); a /= 2
    if (Math.abs(a) < min) continue; if (a < 0) ring.reverse()
    o.push({ h, ring, x: x / ring.length, n: n / ring.length, area: Math.abs(a) })
  }
  return o
}
/** gộp nhiều nhà thành một khối lưới; mau(b) trả [màu tường, màu mái]; cao(b) trả chiều cao. aC = (tâm x, tâm z, cao, số ngẫu nhiên) */
export function khoiNha(list, { mau, cao = (b) => b.h, day = 0 }) {
  const pos = [], nor = [], col = [], aC = [], uv = [], r = seed(11)
  for (const b of list) {
    const H = cao(b), sd = r(), [wc, rc] = mau(b, sd), R = b.ring; let acc = 0
    const push = (x, y, n, a, c, z, k, u) => { pos.push(x, y, -n); nor.push(a, c, z); col.push(k.r, k.g, k.b); aC.push(b.x, -b.n, H, sd); uv.push(u, y) }
    R.forEach((p, i) => { const q = R[(i + 1) % R.length], dx = q[0] - p[0], dn = q[1] - p[1], L = Math.hypot(dx, dn) || 1, a = dn / L, z = dx / L, e = acc + L
      push(p[0], day, p[1], a, 0, z, wc, acc); push(q[0], day, q[1], a, 0, z, wc, e); push(q[0], H, q[1], a, 0, z, wc, e); push(p[0], day, p[1], a, 0, z, wc, acc); push(q[0], H, q[1], a, 0, z, wc, e); push(p[0], H, p[1], a, 0, z, wc, acc); acc = e })
    for (const t of T.ShapeUtils.triangulateShape(R.map((p) => new T.Vector2(p[0], p[1])), [])) for (const k of t) push(R[k][0], H, R[k][1], 0, 1, 0, rc, -1)
  }
  const G = new T.BufferGeometry(), F = (n, a, k) => G.setAttribute(n, new T.Float32BufferAttribute(a, k)); F('position', pos, 3); F('normal', nor, 3); F('color', col, 3); F('aC', aC, 4); F('uv', uv, 2); return G
}

// ---------- khung 3D ----------
export function khung3D({ fov = 30, bong = true, tone = T.NeutralToneMapping } = {}) {
  const R = new T.WebGLRenderer({ canvas: $('gl'), antialias: true, preserveDrawingBuffer: true, alpha: true }); R.setSize(1080, 1920, false)
  R.shadowMap.enabled = bong; R.shadowMap.type = T.PCFShadowMap; R.toneMapping = tone
  return { R, S: new T.Scene(), cam: new T.PerspectiveCamera(fov, 1080 / 1920, 1, 1e5) }
}
/** phòng ánh sáng để vật bóng có thứ mà phản chiếu: tam là danh sách [x, y, z, rộng, cao, sáng, màu] */
export function phongSang(R, tam, nen = '#8a94a0', manh = 1, nhoe = .02) {
  const S = new T.Scene(); S.background = new T.Color(nen).multiplyScalar(manh)
  for (const [x, y, z, w, h, s, c = '#ffffff'] of tam) { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(s), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); S.add(m) }
  const g = new T.PMREMGenerator(R), t = g.fromScene(S, nhoe).texture; g.dispose(); return t
}
export function nang(S, { mau = '#fff3e0', sang = 3, huong = [-.5, .8, .4], tam = [0, 0, 0], r = 100, xa = 300, map = 4096, bias = -.0006, nb = 0 }) {
  const L = new T.DirectionalLight(mau, sang), d = new T.Vector3(...huong).normalize(); L.position.set(...tam).addScaledVector(d, xa); L.target.position.set(...tam); L.castShadow = true
  const c = L.shadow.camera; c.left = c.bottom = -r; c.right = c.top = r; c.near = 1; c.far = xa * 2; L.shadow.mapSize.set(map, map); L.shadow.bias = bias; L.shadow.normalBias = nb; S.add(L, L.target); return L
}
/** đặt máy quay: nhìn vào điểm at (x,y,z), cách d, góc cúi pitch, hướng head (0 là nhìn về bắc) */
export function mayQuay(cam, at, d, pitch, head) {
  const p = pitch * Math.PI / 180, h = head * Math.PI / 180, [x, y, z] = at
  cam.position.set(x - Math.sin(h) * Math.cos(p) * d, y + Math.sin(p) * d, z + Math.cos(h) * Math.cos(p) * d)
  cam.up.set(Math.sin(h) * Math.sin(p), Math.cos(p), -Math.cos(h) * Math.sin(p)); cam.lookAt(x, y, z)
  cam.near = d * .02; cam.far = d * 12; cam.updateProjectionMatrix(); cam.updateMatrixWorld()
}
export const texCanvas = (c, srgb = true) => { const t = new T.CanvasTexture(c); t.colorSpace = srgb ? T.SRGBColorSpace : T.NoColorSpace; t.anisotropy = 8; t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter; return t }
export const COM = `
float h1(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){float a=0.,w=.5;for(int i=0;i<5;i++){a+=w*vn(p);p=p*2.03+7.1;w*=.5;}return a;}
`

// ---------- chữ ----------
$('src').textContent = SPEC.src || ''
const heads = (SPEC.heads || []).map((h) => { const e = el('div', 'head', $('heads')); return { ...h, e, l: h.lines.map((l) => ({ ...l, e: el('div', l.kind, e, l.text) })) } })
export function chu(t) {
  for (const h of heads) {
    const o = Math.min(out((t - h.from) / .35), 1 - ease((t - h.to + .3) / .3)); h.e.style.opacity = o; h.e.style.visibility = o > .002 ? 'visible' : 'hidden'
    for (const l of h.l) { const k = back((t - h.from - (l.at || 0)) / .45); l.e.style.opacity = cl((t - h.from - (l.at || 0)) / .2); l.e.style.transform = `translateY(${(1 - k) * 46}px)` }
  }
}
