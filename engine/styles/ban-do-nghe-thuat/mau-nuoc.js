// Tranh màu nước: nét bút chạy theo đường phố thật, rồi màu loang ra trên giấy.
import { T, SPEC, $, C, nha, nuocCanvas, laNuoc, ROADS, GREEN, RW, duong, canvas, khung3D, curve, cl, mix, seed, texCanvas, COM, V, chu } from './chung.js'
const { R, S } = khung3D({ bong: false, tone: T.NoToneMapping }), cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1)
// phối cảnh trục đo: mặt đất nén theo chiều bắc nam, nhà dựng thẳng lên
const W = 2880, H = 5120, k = SPEC.net || 1.36, NEN = .78, [CX, CN] = SPEC.tam, box = [CX - W / 2 / k, CN - H / 2 / k / NEN, CX + W / 2 / k, CN + H / 2 / k / NEN], X = (x) => (x - box[0]) * k, Y = (n) => (box[3] - n) * k * NEN
const r = seed(17), ink = canvas(W, H), I = ink.getContext('2d'), mau = canvas(W, H), M = mau.getContext('2d'), gio = canvas(W / 2, H / 2), G = gio.getContext('2d')
// nét run tay
const run = (g, p, dong, a = 1.6) => { const q = dong ? [...p, p[0]] : p; g.beginPath(); q.forEach(([x, y], i) => { if (!i) return g.moveTo(x + (r() - .5) * a, y + (r() - .5) * a); const [u, v] = q[i - 1], n = Math.max(1, Math.round(Math.hypot(x - u, y - v) / 34)); for (let j = 1; j <= n; j++) g.lineTo(mix(u, x, j / n) + (r() - .5) * a, mix(v, y, j / n) + (r() - .5) * a) }) }
const xa = (x, y) => Math.hypot((x - W / 2) / W, (y - H / 2) / H * 1.25), lucVe = (x, y) => cl(xa(x, y) * 1.05 + (r() - .5) * .14, .01, .98), xam = (v) => { v = Math.round(v * 255); return `rgb(${v},${v},${v})` }
G.scale(.5, .5); G.fillStyle = '#808080'; G.fillRect(0, 0, W, H); G.lineCap = G.lineJoin = I.lineCap = I.lineJoin = M.lineCap = M.lineJoin = 'round'
M.fillStyle = '#fffdf7'; M.fillRect(0, 0, W, H)
// đất: vệt vàng nhạt loang lổ
for (let i = 0; i < 240; i++) { M.fillStyle = ['rgba(238,205,140,.13)', 'rgba(222,190,150,.13)', 'rgba(190,205,140,.13)'][i % 3]; M.beginPath(); M.ellipse(r() * W, r() * H, 120 + r() * 260, 80 + r() * 190, r() * 3, 0, 7); M.fill() }
M.filter = 'blur(3px)'; for (const q of GREEN) { M.fillStyle = r() < .5 ? '#a9c46b' : '#8fb768'; duong(M, q[2], X, Y, 1); M.fill() } M.filter = 'none'
// nước: hai lớp chồng lệch nhau
const nc = nuocCanvas(box, W / 2, H / 2, '#4f9fc4'), nc2 = nuocCanvas(box, W / 2, H / 2, '#2d7fae'); M.globalAlpha = .82; M.drawImage(nc, 0, 0, W, H)
{ const c = canvas(W / 2, H / 2), g = c.getContext('2d'); g.drawImage(nc2, 0, 0); g.globalCompositeOperation = 'destination-in'; g.filter = 'blur(26px)'; g.drawImage(nc2, 0, 14); g.drawImage(nc2, 0, 0); g.globalCompositeOperation = 'destination-in'; M.globalAlpha = .4; M.drawImage(c, 14, 10, W, H) } M.globalAlpha = 1
// bờ sông bằng nét mực: lấy viền của mặt nạ nước
{ const c = canvas(W, H), g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(nuocCanvas(box, W / 2, H / 2, '#000000'), 0, 0, W, H); const p = g.getImageData(0, 0, W, H).data; I.fillStyle = 'rgba(30,38,58,.8)'; for (let y = 2; y < H - 2; y += 1) for (let x = 2; x < W - 2; x += 1) { const a = p[(y * W + x) * 4 + 3]; if (a > 96 && a < 160) I.fillRect(x + Math.sin(y / 37) * 1.5, y + Math.sin(x / 31) * 1.5, 2.2, 2.2) }
  // sóng nước
  I.strokeStyle = 'rgba(30,60,95,.5)'; I.lineWidth = 2.2; for (let i = 0; i < 1500; i++) { const x = r() * W | 0, y = r() * H | 0; if (p[(y * W + x) * 4 + 3] < 250 || p[(y * W + Math.min(W - 1, x + 60)) * 4 + 3] < 250) continue; I.beginPath(); I.moveTo(x, y); I.quadraticCurveTo(x + 13, y - 9, x + 26, y); I.quadraticCurveTo(x + 39, y + 7, x + 52, y - 1); I.stroke() } }
// đường: chừa trắng, viền mực hai bên
for (const q of ROADS) { const p = q[2].map((v) => [X(v[0]), Y(v[1])]), w = RW[q[0]] * k; M.strokeStyle = RW[q[0]] > 15 ? '#fff3d6' : '#fffaf0'; M.lineWidth = w; run(M, p); M.stroke()
  G.lineWidth = w + 26; p.forEach((v, i) => { if (!i) return; const u = p[i - 1]; G.strokeStyle = xam(lucVe((u[0] + v[0]) / 2, (u[1] + v[1]) / 2) * .85); G.beginPath(); G.moveTo(...u); G.lineTo(...v); G.stroke() }) }
for (const q of ROADS) { const p = q[2].map((v) => [X(v[0]), Y(v[1])]), w = RW[q[0]] * k; I.strokeStyle = 'rgba(34,40,58,.72)'; I.lineWidth = w + 4.5; run(I, p, 0, 1); I.stroke() }
I.globalCompositeOperation = 'destination-out'; for (const q of ROADS) { I.lineWidth = RW[q[0]] * k; I.strokeStyle = '#000'; run(I, q[2].map((v) => [X(v[0]), Y(v[1])]), 0, 1); I.stroke() } I.globalCompositeOperation = 'source-over'
// nhà và cây, vẽ từ xa tới gần
const TUONG = ['#f3dcb8', '#f0cdb0', '#eee3cf', '#dfe3e4', '#f2d79a', '#e9c4b8'], MAI = ['#d9764f', '#c9603f', '#e39a5c', '#b9c3c9', '#d98a72', '#8fa9b8', '#e8b46a'], pick = (a) => a[Math.floor(r() * a.length)]
const ds = [...nha(box, 60).map((b) => ({ n: Math.min(...b.ring.map((p) => p[1])), b })), ...C.trees.filter(([x, n]) => x > box[0] && x < box[2] && n > box[1] && n < box[3]).map((c) => ({ n: c[1], c }))].sort((a, b) => b.n - a.n)
for (const { b, c } of ds) {
  if (c) { const x = X(c[0]), y = Y(c[1]), s = 9 + r() * 8; M.fillStyle = pick(['rgba(110,150,70,.75)', 'rgba(140,170,80,.75)', 'rgba(80,130,80,.7)']); M.beginPath(); M.ellipse(x + 2, y - s, s * 1.15, s, 0, 0, 7); M.fill(); I.strokeStyle = 'rgba(40,58,50,.75)'; I.lineWidth = 2; I.beginPath(); for (let a = -.4; a < 5; a += .5) { const e = s * (.9 + r() * .3); I[a > -.4 ? 'lineTo' : 'moveTo'](x + Math.cos(a) * e, y - s + Math.sin(a) * e) } I.stroke(); continue }
  const hh = (b.h < 40 ? b.h * .95 : b.h * 1.25) * k, p = b.ring.map((q) => [X(q[0]), Y(q[1])]), top = p.map(([x, y]) => [x, y - hh]), cao = b.h > 40, tu = cao ? pick(['#cfe0e6', '#dfe8e8', '#c7d6e0']) : pick(TUONG), ma = cao ? '#eef3f2' : pick(MAI), lv = lucVe(X(b.x), Y(b.n))
  const mat = []; p.forEach((q, i) => { const j = (i + 1) % p.length; if (p[j][0] - q[0] > .5) mat.push([q, p[j], top[j], top[i]]) }) // chỉ mặt quay về phía người xem
  const fill = (g, a, c, o = 0) => { g.beginPath(); a.forEach((v, i) => g[i ? 'lineTo' : 'moveTo'](v[0] + o, v[1] + o)); g.closePath(); g.fillStyle = c; g.fill() }
  I.globalCompositeOperation = 'destination-out'; for (const a of [...mat, top]) fill(I, a, '#000'); I.globalCompositeOperation = 'source-over'
  M.fillStyle = 'rgba(70,80,120,.22)'; M.beginPath(); p.forEach((v, i) => M[i ? 'lineTo' : 'moveTo'](v[0] + 12, v[1] + 3)); M.fill()
  const o = (r() - .5) * 5; for (const a of mat) { fill(M, a, tu, o); const w = a[1][0] - a[0][0], n = a[1][1] - a[0][1]; fill(M, a, n > 0 ? 'rgba(80,80,120,.26)' : 'rgba(80,80,120,.12)', o) } fill(M, top, ma, o)
  fill(G, [...mat].flat().length ? [[Math.min(...p.map((v) => v[0])) - 8, Math.max(...p.map((v) => v[1])) + 8], [Math.max(...p.map((v) => v[0])) + 8, Math.max(...p.map((v) => v[1])) + 8], [Math.max(...p.map((v) => v[0])) + 8, Math.min(...top.map((v) => v[1])) - 8], [Math.min(...p.map((v) => v[0])) - 8, Math.min(...top.map((v) => v[1])) - 8]] : top, xam(cl(lv + .1)))
  I.strokeStyle = 'rgba(30,34,52,.9)'; I.lineWidth = cao ? 3.2 : 2.3; for (const a of [...mat, top]) { run(I, a, 1, 1.8); I.stroke() }
  I.lineWidth = 1.7; I.strokeStyle = 'rgba(30,34,52,.6)'; for (const a of mat) { const w = a[1][0] - a[0][0], dy = a[1][1] - a[0][1]; if (w < 13) continue; const nx = Math.floor(w / 12), ny = Math.floor(hh / 13); for (let u = 0; u < nx; u++) for (let v = 0; v < ny; v++) if (r() < .66) { const x = a[0][0] + (u + .5) * w / nx, y = a[0][1] + dy * (u + .5) / nx - (v + .55) * hh / ny; I.strokeRect(x - 2.4, y - 3.4, 4.8, 6.5) } }
}
// thuyền buồm
for (const [n, dx] of SPEC.thuyen || []) { let a = null, e = null; for (let x = -900; x < 1300; x += 10) if (laNuoc(x, n)) { a ??= x; e = x } if (a === null) continue; const x = X(mix(a, Math.min(e, a + 700), dx)), y = Y(n); M.fillStyle = '#fffaf0'; I.lineWidth = 3; I.strokeStyle = 'rgba(30,34,52,.95)'; for (const p of [[[x, y - 74], [x, y - 10], [x + 40, y - 14]], [[x - 5, y - 58], [x - 5, y - 10], [x - 32, y - 13]], [[x - 40, y - 5], [x + 46, y - 5], [x + 30, y + 14], [x - 28, y + 14]]]) { M.fillStyle = p.length > 3 ? '#c9603f' : '#fffaf0'; M.beginPath(); p.forEach((v, i) => M[i ? 'lineTo' : 'moveTo'](...v)); M.fill(); run(I, p, 1, 1); I.stroke() } }
const U = { tI: V(texCanvas(ink, false)), tM: V(texCanvas(mau, false)), tG: V(texCanvas(gio, false)), uA: V(new T.Vector4()), uR: V(0), uNet: V(0), uMau: V(0), uT: V(0) }
S.add(new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ uniforms: U, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: COM + `
uniform sampler2D tI,tM,tG;uniform vec4 uA;uniform float uR,uNet,uMau;varying vec2 v;
void main(){
  vec2 p=(v-.5)*vec2(1080.,1920.);float c=cos(uR),s=sin(uR);p=mat2(c,s,-s,c)*p*uA.z+uA.xy;vec2 u=p/vec2(${W}.,${H}.)+.5;
  float gr=vn(p*.42)*.5+vn(p*.9)*.35+vn(p*.17)*.15; // thớ giấy
  vec3 giay=vec3(.976,.957,.914)*(.965+.05*gr);
  vec2 w=vec2(vn(p*.028)-.5,vn(p*.028+40.)-.5)*9.+vec2(vn(p*.11)-.5,vn(p*.11+9.)-.5)*4.;vec2 q=u+w/vec2(${W}.,${H}.);
  vec3 m=texture2D(tM,q).rgb,mo=textureLod(tM,q,4.).rgb;float da=dot(m,vec3(.333)),db=dot(mo,vec3(.333));
  float lo=fb(p*.0042),l2=fb(p*.013+30.);
  vec3 dam=1.-m;dam*=.62+.95*lo+.35*(l2-.5);dam*=1.+clamp((db-da)*1.6,-.1,.5);dam*=.86+.32*gr; // loang, viền đậm, hạt màu đọng trong thớ giấy
  vec2 e=(u-.5)*vec2(1.,1.);float ven=max(abs(e.x)*2.+(fb(p*.006)-.5)*.16+(vn(p*.05)-.5)*.02,abs(e.y)*2.+(fb(p*.006+9.)-.5)*.09+(vn(p*.05)-.5)*.012);float trong=smoothstep(.935,.92,ven);
  dam*=trong*(1.+.7*smoothstep(.89,.925,ven));
  float d=length((u-.5)*vec2(1.,1.25)),lan=d+(fb(p*.0035+3.)-.5)*.42+(vn(p*.03)-.5)*.03,k=uMau-lan;
  float co=smoothstep(0.,.035,k),uot=exp(-k*k/.0011)*step(-.03,k);dam*=co*(1.+.55*exp(-max(k,0.)/.02));
  vec3 o=giay*(1.-clamp(dam,0.,.93))-uot*.02;
  float a=texture2D(tI,u).a,ti=texture2D(tG,u).r;a*=smoothstep(ti-.012,ti+.012,uNet)*(.62+.5*gr)*smoothstep(1.,.96,ven);
  o=mix(o,vec3(.13,.15,.23),clamp(a,0.,1.)*.92);
  o*=1.-.16*smoothstep(.55,1.15,length((v-.5)*vec2(1.2,1.5)));
  gl_FragColor=vec4(o,1.);}` })))
{ const e = document.createElement('div'); e.className = 'full'; e.style.background = 'radial-gradient(ellipse 620px 210px at 540px 325px,rgba(251,246,234,.93) 30%,rgba(251,246,234,.7) 62%,transparent)'; $('phu').append(e) }
document.body.style.setProperty('--chu', '#232a42'); $('heads').style.textShadow = '0 0 22px #fbf6ea,0 0 22px #fbf6ea,0 0 8px #fbf6ea'; $('src').style.textShadow = '0 0 6px #fbf6ea,0 0 6px #fbf6ea'
const kz = curve([[0, 1.15], [2, 1.55], [4.6, 2.55], [6, 2.86]]), kr = curve([[0, -.13], [6, 0]]), kx = curve([[0, 60], [5, 0], [6, 0]]), ky = curve([[0, 160], [4.8, 0], [6, 0]]), kn = curve([[0, .03], [1.4, .42], [3.4, 1.02], [6, 1.1]]), km = curve([[0, -.3], [.7, -.22], [2, .2], [4.7, 1.25], [6, 1.4]])
window.seek = (t) => { U.uA.value.set(kx(t), ky(t), kz(t), 0); U.uR.value = kr(t); U.uNet.value = kn(t); U.uMau.value = km(t); R.render(S, cam); chu(t) }
