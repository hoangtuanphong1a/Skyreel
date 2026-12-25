// Thành phố bằng gạch đồ chơi: mỗi viên gạch là một ô đất thật, xếp dần từ giữa ra.
import { T, SPEC, $, el, C, nha, nuoc, laNuoc, ROADS, GREEN, RW, duong, canvas, khung3D, phongSang, nang, mayQuay, curve, cl, ease, mix, seed, chu } from './chung.js'
const { R, S, cam } = khung3D({ fov: 30 })
const O = 26, NX = 118, NN = 176, [CX, CN] = SPEC.tam, X0 = CX - NX * O / 2, N0 = CN - NN * O / 2, box = [X0, N0, X0 + NX * O, N0 + NN * O]
// vẽ dữ liệu vào lưới rồi đọc lại từng ô
const P = 6, c = canvas(NX * P, NN * P), g = c.getContext('2d', { willReadFrequently: true }), X = (x) => (x - X0) / O * P, Y = (n) => (NN - (n - N0) / O) * P
const doc = (ve) => { g.globalAlpha = 1; g.fillStyle = '#000'; g.fillRect(0, 0, c.width, c.height); ve(); const p = g.getImageData(0, 0, c.width, c.height).data; return (i, j) => { let r = 0, b = 0, k = 0; for (let y = 0; y < P; y++) for (let x = 0; x < P; x++) { const o = (((NN - 1 - j) * P + y) * c.width + i * P + x) * 4; if (p[o + 1] > 100) { k++; b += p[o] } r++ } return [k / r, k ? b / k : 0] } }
const dNha = doc(() => { for (const b of nha(box)) { g.fillStyle = `rgb(${Math.min(255, b.h)},255,0)`; duong(g, b.ring, X, Y, 1); g.fill() } })
const dDuong = doc(() => { g.strokeStyle = '#0f0'; g.lineCap = 'round'; for (const q of ROADS) if (RW[q[0]] > 15) { g.lineWidth = P * .95; duong(g, q[2], X, Y); g.stroke() } })
const dCay = doc(() => { g.fillStyle = '#0f0'; for (const q of GREEN) { duong(g, q[2], X, Y, 1); g.fill() } })
const r = seed(7), pick = (a) => a[Math.floor(r() * a.length)]
const M = { nuoc: ['#1f8fd8', '#2799e0', '#1b86cf'], duong: ['#5b6168'], cay: ['#3fa845', '#57b947', '#2f9440'], cat: ['#f0d9a0', '#e9cf90'], dat: ['#a8cf6a', '#d9d4c3', '#cfd3d2'], nha: ['#f7f4ec', '#f7f4ec', '#e9e2d0', '#e8503a', '#f4b92e', '#f08a3c', '#9ccbe0', '#c9cdd0'] }
const o = Array.from({ length: NX }, (_, i) => Array.from({ length: NN }, (_, j) => {
  const x = X0 + (i + .5) * O, n = N0 + (j + .5) * O, w = laNuoc(x, n), d = dDuong(i, j)[0] > .42, [k, h] = dNha(i, j)
  if (d) return { k: 'duong', cau: w, h: 0 }; if (w) return { k: 'nuoc', h: 0 }
  const bo = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => laNuoc(x + a * O * 1.4, n + b * O * 1.4))
  if (dCay(i, j)[0] > .4) return { k: 'cay', h: 0 }
  if (k > .3) return { k: 'nha', h: cl(Math.round(h / 13 + r() * .7), 1, 15) }
  return { k: bo ? (x > CX + 900 ? 'cat' : 'cay') : r() < .16 ? 'cay' : 'dat', h: 0 }
}))
// gộp ô cạnh nhau thành viên gạch 2x4, 2x2, 1x2 như đồ chơi thật
const vien = [], num = [], done = o.map((q) => q.map(() => false))
for (let j = 0; j < NN; j++) for (let i = 0; i < NX; i++) {
  if (done[i][j]) continue; const a = o[i][j]; let w = 1, l = 1
  for (const [p, q] of r() < .5 ? [[2, 4], [2, 2], [1, 2], [2, 1]] : [[4, 2], [2, 2], [2, 1], [1, 2]]) {
    if (a.k === 'nha' && (p > 2 || q > 2)) continue; if (i + p > NX || j + q > NN) continue; let ok = true
    for (let u = 0; u < p && ok; u++) for (let v = 0; v < q; v++) { const b = o[i + u][j + v]; if (done[i + u][j + v] || b.k !== a.k || !!b.cau !== !!a.cau || Math.abs(b.h - a.h) > (a.h > 4 ? 5 : 1)) { ok = false; break } }
    if (ok) { w = p; l = q; break }
  }
  for (let u = 0; u < w; u++) for (let v = 0; v < l; v++) done[i + u][j + v] = true
  const cx = i + w / 2 - NX / 2, cz = -(j + l / 2 - NN / 2), dd = Math.hypot(cx, cz * .7), mau = pick(M[a.k]), nen = a.k === 'nuoc' ? -.55 : 0
  const add = (y, h, m, lop) => vien.push({ x: cx, z: cz, y, h, w, l, m, t: dd * .021 + lop * .075 + r() * .12, k: a.k })
  add(nen - 1.2, 1.2, a.k === 'nha' ? '#cfd3d2' : mau, 0)
  if (a.k === 'nha') for (let y = 0; y < a.h; y++) add(y * 1.2, 1.2, a.h > 5 && y % 2 ? '#7fc4de' : mau, y + 1)
  if (a.cau) { add(-1.75, 1.2, '#2799e0', 0); vien[vien.length - 2].y = .5; vien[vien.length - 2].h = .6; vien[vien.length - 2].t += .5 }
  const top = vien[vien.length - 1]
  if (a.k !== 'duong') for (let u = 0; u < w; u++) for (let v = 0; v < l; v++) num.push({ v: top, x: cx - w / 2 + u + .5, z: cz - l / 2 + v + .5 })
}
// viên gạch bo cạnh nhẹ
function gachGeo() { const s = new T.Shape(), e = .485; s.moveTo(-e, -e); s.lineTo(e, -e); s.lineTo(e, e); s.lineTo(-e, e); const b = .03, q = new T.ExtrudeGeometry(s, { depth: 1 - b * 2, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelOffset: -b, bevelSegments: 1 }); q.rotateX(-Math.PI / 2); q.translate(0, b, 0); return q }
const mat = new T.MeshPhysicalMaterial({ roughness: .3, clearcoat: .5, clearcoatRoughness: .18, envMapIntensity: .8 })
const G = new T.InstancedMesh(gachGeo(), mat, vien.length), N = new T.InstancedMesh(new T.CylinderGeometry(.3, .3, .2, 14, 1).translate(0, .1, 0), mat, num.length), q0 = new T.Color()
vien.forEach((v, i) => G.setColorAt(i, q0.set(v.m))); num.forEach((n, i) => N.setColorAt(i, q0.set(n.v.m)))
// cây đồ chơi: ba tầng nón
const cay = []; for (const v of vien) if (v.k === 'cay' && r() < .5) cay.push({ v, s: .75 + r() * .4 })
const CG = [new T.CylinderGeometry(.18, .2, .5, 8).translate(0, .25, 0), new T.CylinderGeometry(.1, .85, 1.1, 10).translate(0, .95, 0), new T.CylinderGeometry(.04, .62, 1, 10).translate(0, 1.7, 0)].map((q, i) => { const m = new T.InstancedMesh(q, new T.MeshPhysicalMaterial({ color: i ? (i > 1 ? '#3fb14a' : '#2c9a3f') : '#8a5a34', roughness: .35, clearcoat: .4 }), cay.length); return m })
// thuyền trên sông
const thuyen = [[26, .5, -1], [6, .35, 1], [-14, .6, -1], [-34, .4, 1], [-58, .6, -1]].map(([z, f, d]) => { const j = Math.round(-z + NN / 2), a0 = o.findIndex((q, i) => i > 4 && q[j].k === 'nuoc' && q[j + 4]?.k === 'nuoc'); let a1 = a0; while (o[a1 + 1]?.[j].k === 'nuoc') a1++; const x = mix(a0, a1, f) - NX / 2; const b = new T.Group(), a = (w, h, l, y, c, z0 = 0) => { const m = new T.Mesh(gachGeo(), new T.MeshPhysicalMaterial({ color: c, roughness: .3, clearcoat: .5 })); m.scale.set(w, h, l); m.position.set(0, y, z0); m.castShadow = true; b.add(m) }; a(2, .8, 4.4, 0, '#e8402f'); a(1.6, .7, 2, .8, '#ffffff', .4); a(.6, .9, .6, 1.5, '#f4b92e', .4); S.add(b); return { b, x, z, d } })
for (const m of [G, N, ...CG]) { m.castShadow = m.receiveShadow = true; m.frustumCulled = false; S.add(m) }
{ const m = new T.Mesh(new T.PlaneGeometry(NX, NN).rotateX(-Math.PI / 2), new T.MeshStandardMaterial({ color: '#1a78bd', roughness: .6 })); m.position.y = -1.9; m.receiveShadow = true; S.add(m) }
S.fog = new T.Fog('#bfe3f5', 120, 260); S.background = new T.Color('#bfe3f5')
S.environment = phongSang(R, [[0, 9, 2, 9, 5, 7], [-9, 5, 0, 5, 7, 4, '#fff0d8'], [9, 3, 4, 4, 6, 2, '#cfe6ff']], '#93a3b3', .75); S.environmentIntensity = .75
nang(S, { sang: 2.7, huong: [-.62, .8, .38], tam: [0, 0, 0], r: 88, xa: 200, nb: .03 })
el('div', 'nhoe', $('phu')); document.body.style.setProperty('--chu', '#123247')
$('heads').style.textShadow = '0 0 26px rgba(255,255,255,.95),0 0 8px rgba(255,255,255,.8)'; $('src').style.textShadow = '0 0 8px #fff,0 0 4px #fff'
const kd = curve([[0, 40], [2.6, 84], [6, 128]]), kp = curve([[0, 30], [2.8, 40], [6, 47]]), kh = curve([[0, -34], [6, 14]]), kz = curve([[0, 10], [6, 2]]), kx = curve([[0, 2], [2, -1], [6, -9]])
const m4 = new T.Matrix4(), q4 = new T.Quaternion(), p3 = new T.Vector3(), s3 = new T.Vector3(), eu = new T.Euler()
const roi = (t) => { const x = t / .5; if (x <= 0) return 60; if (x < 1) return 13 * (1 - x * x); const b = (t - .5) / .22; return b < 1 ? .55 * 4 * b * (1 - b) : 0 }
window.seek = (t) => {
  const T0 = -.75
  vien.forEach((v, i) => { v.d = roi(t - v.t - T0 * (v.k === 'nha' ? .35 : 1)); const an = v.d >= 60; p3.set(v.x, an ? -500 : v.y + v.d, v.z); eu.set(v.d * .02 * (i % 3 - 1), 0, v.d * .02 * (i % 5 - 2)); q4.setFromEuler(eu); s3.set(v.w - .02, v.h, v.l - .02); m4.compose(p3, q4, s3); G.setMatrixAt(i, m4) }); G.instanceMatrix.needsUpdate = true
  q4.identity(); s3.set(1, 1, 1)
  num.forEach((n, i) => { p3.set(n.x, n.v.d >= 60 ? -500 : n.v.y + n.v.h + n.v.d, n.z); m4.compose(p3, q4, s3); N.setMatrixAt(i, m4) }); N.instanceMatrix.needsUpdate = true
  cay.forEach((k, i) => { const d = roi(t - k.v.t - .15); p3.set(k.v.x, d >= 60 ? -500 : d + .1, k.v.z); s3.setScalar(k.s * 1.25); m4.compose(p3, q4, s3); for (const m of CG) m.setMatrixAt(i, m4) }); for (const m of CG) m.instanceMatrix.needsUpdate = true
  thuyen.forEach((b) => { const d = roi(t - 1.1 - Math.abs(b.z) * .02); b.b.position.set(b.x, d >= 60 ? -500 : -.3 + d + Math.sin(t * 3 + b.z) * .06, b.z + b.d * t * 1.5); b.b.rotation.y = b.d > 0 ? Math.PI : 0 })
  mayQuay(cam, [kx(t), 1, kz(t)], kd(t), kp(t), kh(t)); R.render(S, cam); chu(t)
}
