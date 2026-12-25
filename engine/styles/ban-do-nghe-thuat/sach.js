// Sách giấy nổi: mở trang sách, nhà cửa bằng giấy cắt dựng lên. Gáy sách trùng với dòng sông.
import { T, SPEC, $, C, nha, nuocCanvas, laNuoc, ROADS, GREEN, RW, duong, canvas, khung3D, phongSang, nang, mayQuay, curve, cl, mix, ease, back, seed, texCanvas, chu } from './chung.js'
const { R, S, cam } = khung3D({ fov: 30 })
const [CX, CN] = SPEC.tam, W = 5, D = 8.4, M = 430, box = [CX - W * M, CN - D / 2 * M, CX + W * M, CN + D / 2 * M], rnd = seed(5)
const hat = (g, w, h, a = .05) => { const s = canvas(256, 256), q = s.getContext('2d'), d = q.createImageData(256, 256), r = seed(3); for (let i = 0; i < 65536; i++) { const v = r() < .5 ? 0 : 255; d.data.set([v, v, v, r() * 255 * a], i * 4) } q.putImageData(d, 0, 0); g.globalCompositeOperation = 'source-atop'; g.fillStyle = g.createPattern(s, 'repeat'); g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'source-over' }
// trang in bản đồ
const PW = 2560, PH = Math.round(PW * D / (2 * W)), page = canvas(PW, PH), g = page.getContext('2d'), k = PW / (2 * W * M), X = (x) => (x - box[0]) * k, Y = (n) => (box[3] - n) * k
g.fillStyle = '#f7ead2'; g.fillRect(0, 0, PW, PH); g.fillStyle = '#b9d69a'; for (const q of GREEN) { duong(g, q[2], X, Y, 1); g.fill() }
g.fillStyle = '#efd9b8'; for (const b of nha(box)) { duong(g, b.ring, X, Y, 1); g.fill() }
g.drawImage(nuocCanvas(box, PW, PH, '#5fbcc4'), 0, 0)
g.lineCap = g.lineJoin = 'round'; for (const q of ROADS) { duong(g, q[2], X, Y); g.lineWidth = RW[q[0]] * k * 1.25; g.strokeStyle = RW[q[0]] > 15 ? '#f29a6b' : '#fffaf0'; g.stroke() }
hat(g, PW, PH); { const s = g.createLinearGradient(PW / 2 - 90, 0, PW / 2 + 90, 0); s.addColorStop(0, 'rgba(60,40,30,0)'); s.addColorStop(.5, 'rgba(60,40,30,.4)'); s.addColorStop(1, 'rgba(60,40,30,0)'); g.fillStyle = s; g.fillRect(PW / 2 - 90, 0, 180, PH) }
const pt = texCanvas(page), nua = (u) => { const t = pt.clone(); t.repeat.set(.5, 1); t.offset.set(u, 0); t.needsUpdate = true; return t }
// bìa
const bia = canvas(900, 1512), b = bia.getContext('2d'); b.fillStyle = '#17616b'; b.fillRect(0, 0, 900, 1512); hat(b, 900, 1512, .09); b.strokeStyle = '#f3c77a'; b.lineWidth = 9; b.strokeRect(58, 58, 784, 1396); b.lineWidth = 3; b.strokeRect(78, 78, 744, 1356)
b.fillStyle = '#f7ead2'; b.textAlign = 'center'; b.font = '800 172px BVP'; b.letterSpacing = '-4px'; b.fillText('Đà Nẵng', 450, 560); b.font = '600 50px BVP'; b.letterSpacing = '0px'; b.fillStyle = '#f3c77a'; b.fillText('sách nổi', 450, 650)
b.lineWidth = 12; b.lineCap = 'round'; b.strokeStyle = '#f3c77a'; for (let i = 0; i < 4; i++) { b.globalAlpha = 1 - i * .2; b.beginPath(); for (let x = 190; x <= 710; x += 6) b[x > 190 ? 'lineTo' : 'moveTo'](x, 900 + i * 62 + Math.sin((x + i * 60) / 42) * 20); b.stroke() } b.globalAlpha = 1
const giay = (o) => new T.MeshStandardMaterial({ roughness: .95, ...o }), trai = new T.Group(), phai = new T.Group(); S.add(trai, phai)
const DAY = .16, box3 = (side, ms) => { const q = new T.Mesh(new T.BoxGeometry(W, DAY, D), ms); q.position.set(side * W / 2, -DAY / 2, 0); q.castShadow = q.receiveShadow = true; return q }
const canh = giay({ color: '#fff7e6' }), biaM = giay({ map: texCanvas(bia), roughness: .7 }), biaTr = giay({ color: '#17616b' })
{ const t = biaM.map; t.center.set(.5, .5); t.rotation = Math.PI } // mặt dưới của trang phải là bìa
trai.add(box3(-1, [canh, canh, giay({ map: nua(0) }), biaTr, canh, canh])); phai.add(box3(1, [canh, canh, giay({ map: nua(.5) }), biaM, canh, canh]))
// tấm giấy đứng: mỗi hàng là đường chân trời thật của một dải nhà
const TAM = [], TG = 300, B = nha(box, 90)
function tam(ben, z, w, h, ve, { t, x = 0, op = {}, bo } = {}) { // ben -1 trang trái, 1 trang phải; x là mép gần gáy
  const cw = Math.round(w * TG), ch = Math.round(h * TG), c = canvas(cw, ch), q = c.getContext('2d'); ve(q, cw, ch); hat(q, cw, ch, .07); const tx = texCanvas(c)
  const m = new T.Mesh(new T.PlaneGeometry(w, h).translate(ben * (x + w / 2), h / 2, 0), giay({ map: tx, alphaTest: .5, side: T.DoubleSide, ...op })); m.castShadow = m.receiveShadow = true
  const p = new T.Group(); p.add(m); p.position.set(0, .004, z); (ben < 0 ? trai : phai).add(p); TAM.push({ p, t, bo }); return p
}
const NH = SPEC.hang || 9, mauHang = (f) => new T.Color('#ee6a4c').lerp(new T.Color('#f6b25e'), cl(f * 2)).lerp(new T.Color('#8fc7c9'), cl(f * 2 - 1))
for (let i = 0; i < NH; i++) {
  const f = i / (NH - 1), z = mix(3.75, -2.75, f), n = CN - z * M, dn = 6.5 / (NH - 1) * M / 2, hang = B.filter((q) => Math.abs(q.n - n) < dn), O = 24, cot = Math.round(W * M / O)
  for (const ben of [-1, 1]) {
    const H = new Float32Array(cot); for (const q of hang) for (const p of [q.x, ...q.ring.map((v) => v[0])]) { const j = Math.floor((p - CX) * ben / O); if (j >= 0 && j < cot) H[j] = Math.max(H[j], q.h) }
    let dau = -1; for (let j = 0; j < cot; j++) { const x = CX + ben * (j + .5) * O; if (laNuoc(x, n)) H[j] = -1; else if (H[j] >= 0) dau = j }
    if (dau < 0) continue
    const cao = (h) => h < 0 ? 0 : .2 + Math.min(1, h / 180) ** .78 * 2.5, mh = mauHang(f), toi = '#' + mh.clone().multiplyScalar(.6).getHexString(), sang = '#' + mh.clone().lerp(new T.Color('#fff4dc'), .75).getHexString()
    tam(ben, z, W - .08, 3, (q, w, h) => {
      const px = w / cot; let j = 0
      while (j < cot) { let e = j + 1; const lim = 2 + Math.floor(rnd() * 3); let m = H[j]; if (m < 0) { j++; continue } while (e < cot && e - j < lim && H[e] >= 0 && Math.abs(H[e] - m) < 22) { m = Math.max(m, H[e]); e++ }
        const a = ben > 0 ? j * px : w - e * px, ww = (e - j) * px, hh = (cao(m) + rnd() * .07) * TG, y = h - hh; q.fillStyle = '#' + mh.clone().offsetHSL(0, 0, (rnd() - .5) * .07).getHexString(); q.fillRect(a, y, ww + 1, hh)
        if (m < 40 && rnd() < .55) { q.beginPath(); q.moveTo(a - 1, y + 1); q.lineTo(a + ww / 2, y - 20); q.lineTo(a + ww + 1, y + 1); q.fillStyle = toi; q.fill() }
        q.fillStyle = sang; const nc = Math.max(1, Math.floor(ww / 15)); for (let yy = y + 12; yy < h - 12; yy += 19) for (let u = 0; u < nc; u++) if (rnd() < .62) q.fillRect(a + (u + .5) * ww / nc - 3.5, yy, 7, 10)
        q.fillStyle = 'rgba(255,250,235,.55)'; q.fillRect(a, y, ww, 3); j = e }
    }, { t: 1.55 + (1 - f) * .1 + f * .75 + (ben > 0 ? .06 : 0) })
  }
}
// núi Sơn Trà, mặt trời, mây ở phía sau
const nui = (q, w, h, s, c, a, u0) => { q.fillStyle = c; q.beginPath(); q.moveTo(0, h); for (let x = 0; x <= w; x += 4) { const u = x / w + u0; q.lineTo(x, h - h * a * mix(.74, 1, ease(u + .5)) * (.35 + .4 * Math.sin(u * 3 + s) ** 2 + .16 * Math.sin(u * 9 + s * 2) + .05 * Math.sin(u * 23 + s))) } q.lineTo(w, h); q.fill() }
for (const ben of [-1, 1]) [['#7fb58d', .62, 0], ['#5a9c86', .8, 1], ['#3f8583', 1, 2]].forEach(([c, a, i]) => tam(ben, -3.1 - i * .4, W - .1, 2.5 + i * .35, (q, w, h) => { nui(q, w, h, i * 1.7 + 2, c, a, ben < 0 ? -1 : 0) }, { t: 2.15 + i * .14 }))
tam(1, -4.05, 1.9, 4.75, (q, w, h) => { q.fillStyle = '#fff4dc'; q.fillRect(w / 2 - 7, w / 2, 14, h); q.fillStyle = '#ffce54'; for (let i = 0; i < 16; i++) { q.save(); q.translate(w / 2, w / 2); q.rotate(i * Math.PI / 8); q.beginPath(); q.moveTo(-34, -w * .33); q.lineTo(0, -w * .49); q.lineTo(34, -w * .33); q.fill(); q.restore() } q.beginPath(); q.arc(w / 2, w / 2, w * .35, 0, 7); q.fillStyle = '#f9a93a'; q.fill() }, { t: 2.6, x: .15 })
for (const [ben, x, z, w, h, t] of [[-1, .9, -2.4, 2.3, 4.6, 2.7], [1, 2.6, -1.9, 2, 4.1, 2.85], [-1, 3, -3.6, 1.8, 5.2, 2.8]]) tam(ben, z, w, h, (q, cw) => { q.fillStyle = 'rgba(255,255,255,.95)'; q.fillRect(cw / 2 - 2, 100, 4, 5000); q.fillStyle = '#ffffff'; for (const [a, b, r] of [[.25, .24, .15], [.45, .17, .17], [.68, .2, .16], [.82, .27, .11], [.5, .28, .16], [.35, .29, .14]]) { q.beginPath(); q.arc(a * cw, b * cw, r * cw, 0, 7); q.fill() } }, { t, x })
// cầu giấy vắt qua gáy sách, thuyền giấy
function cau(z, ve, t, w = 3.4, h = 1.5) { const c = canvas(w * TG, h * TG); ve(c.getContext('2d'), c.width, c.height); hat(c.getContext('2d'), c.width, c.height, .06); const m = new T.Mesh(new T.PlaneGeometry(w, h).translate(0, h / 2, 0), giay({ map: texCanvas(c), alphaTest: .5, side: T.DoubleSide })); m.castShadow = true; const p = new T.Group(); p.add(m); p.position.set(SPEC.songX || 0, .01, z); S.add(p); TAM.push({ p, t, roi: true }); return p }
cau((CN + 3259) / M, (q, w, h) => { q.fillStyle = '#c9553d'; q.fillRect(0, h - 74, w, 20); for (const x of [.14, .38, .62, .86]) q.fillRect(w * x - 9, h - 60, 18, 60); q.strokeStyle = '#ffc12e'; q.lineWidth = 30; q.lineCap = 'round'; q.beginPath(); for (let x = .03; x <= .9; x += .005) q[x > .03 ? 'lineTo' : 'moveTo'](x * w, h - 78 - Math.abs(Math.sin(x * 9.8)) * 130); q.stroke(); q.beginPath(); q.arc(.92 * w, h - 130, 38, 0, 7); q.fillStyle = '#ffc12e'; q.fill(); q.beginPath(); q.moveTo(.93 * w, h - 160); q.lineTo(.995 * w, h - 118); q.lineTo(.93 * w, h - 100); q.fill(); q.lineWidth = 4; q.strokeStyle = '#ffe08a'; for (let x = .08; x < .9; x += .035) { q.beginPath(); q.moveTo(x * w, h - 74); q.lineTo(x * w, h - 78 - Math.abs(Math.sin(x * 9.8)) * 130); q.stroke() } }, 2.35, 2.5, 1.2)
const thuyen = [[0, 2.2, '#ffffff'], [.12, .2, '#ffe08a'], [-.05, -1.4, '#ffffff']].map(([x, z, c], i) => { const p = cau(z, (q, w, h) => { q.fillStyle = c; q.beginPath(); q.moveTo(w * .1, h * .62); q.lineTo(w * .9, h * .62); q.lineTo(w * .74, h); q.lineTo(w * .26, h); q.fill(); q.fillStyle = '#e8603f'; q.beginPath(); q.moveTo(w * .5, 0); q.lineTo(w * .5, h * .56); q.lineTo(w * .85, h * .56); q.fill(); q.fillStyle = '#fff'; q.beginPath(); q.moveTo(w * .46, h * .12); q.lineTo(w * .46, h * .56); q.lineTo(w * .2, h * .56); q.fill() }, 2.8 + i * .15, .55, .55); p.position.x += x; return { p, x: p.position.x, i } })
// mặt bàn
const ban = new T.Mesh(new T.PlaneGeometry(200, 200).rotateX(-Math.PI / 2), giay({ color: '#f0a98c' })); ban.position.y = -DAY - .01; ban.receiveShadow = true; S.add(ban); S.background = new T.Color('#f0a98c'); S.fog = new T.Fog('#f7c3a6', 26, 60); S.background = new T.Color('#f7c3a6')
S.environment = phongSang(R, [[0, 9, 0, 9, 9, 2.4]], '#dcd2cc', .8); S.environmentIntensity = .75; nang(S, { sang: 2.6, huong: [-.55, .8, .52], tam: [0, 1, 0], r: 8.5, xa: 30, bias: -.0008, nb: .02 })
document.body.style.setProperty('--chu', '#3d2230')
const kx = curve([[0, -2.1], [.6, -2], [1.9, 0], [6, 0]]), kd = curve([[0, 19], [1.9, 34], [3, 33], [6, 24.5]]), kp = curve([[0, 62], [1.6, 46], [6, 27]]), kh = curve([[0, -14], [6, 13]]), ky = curve([[0, .2], [2, .8], [6, 2.05]])
window.seek = (t) => {
  const a = ease((t - .45) / 1.35); phai.rotation.z = (1 - a) * (Math.PI - .001); phai.position.y = (1 - a) * .06 + Math.sin(a * Math.PI) * .05
  for (const q of TAM) { const u = (t - q.t) / .6, z = u <= 0 ? 0 : u < 1 ? back(u) : 1 + Math.sin((t - q.t - .6) * 9) * .02 * Math.exp(-(t - q.t - .6) * 2.5); q.p.rotation.x = (1 - z) * Math.PI / 2 * .995; q.p.visible = u > 0 && a > .55 }
  thuyen.forEach((q) => { q.p.position.x = q.x + Math.sin(t * .9 + q.i) * .07; q.p.rotation.z = Math.sin(t * 2.4 + q.i * 2) * .06 })
  mayQuay(cam, [kx(t), ky(t), -.2], kd(t), kp(t), kh(t)); R.render(S, cam); chu(t)
}
