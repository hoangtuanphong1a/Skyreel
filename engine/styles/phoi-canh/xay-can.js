// Đoạn "xây căn hộ từ bản vẽ": bản vẽ, tường mọc lên, hoàn thiện, đặt nội thất, rồi đi từng phòng.
// Ảnh như thật (samples/.../anh/can) được chiếu lên khuôn 3D đúng kích thước, nên máy quay đi có chiều sâu thật.
import * as THREE from './vendor/three.module.js'
import { dungCanHo, TUONG, CUA, KINH, CAO } from './can-ho.js'
import { GOC } from './goc-may.js'
const X = SPEC.xayCan, TI = 1280 / 704, B = X.moc
const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.setSize(W, H); r.toneMapping = THREE.NoToneMapping; r.outputColorSpace = THREE.LinearSRGBColorSpace
const tai = async (u) => { const t = new THREE.Texture(await load(u)); t.colorSpace = THREE.NoColorSpace; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t }
const anh = {}; for (const p of ['tong', ...X.phong.map((q) => q.goc)]) anh[p] = { tho: await tai(`${M.can}/${p}-tho.jpg`), nen: await tai(`${M.can}/${p}-nen.jpg`), xong: await tai(`${M.can}/${p}-xong.jpg`), tham: await tai(`${M.can}/${p}-tham.jpg`), khung: await tai(`${M.can}/${p}-khung.jpg`), cuoi: await tai(`${M.can}/${p}-cuoi.jpg`) }
// --- bản vẽ nét ---
const ve = document.createElement('canvas'), K = 2.6; ve.width = 760 * K; ve.height = 830 * K
{ const c = ve.getContext('2d'); c.fillStyle = '#f5f0e6'; c.fillRect(0, 0, ve.width, ve.height); c.scale(K, K); c.translate(-543, -298); c.strokeStyle = 'rgba(120,140,170,.16)'; c.lineWidth = .6; for (let x = 540; x < 1310; x += 20.15) { c.beginPath(); c.moveTo(x, 290); c.lineTo(x, 1140); c.stroke() } for (let y = 290; y < 1140; y += 18.05) { c.beginPath(); c.moveTo(540, y); c.lineTo(1310, y); c.stroke() }
  c.strokeStyle = '#b08a66'; c.lineWidth = 1.5; const R = (a, b, d, e, q = 3) => { c.beginPath(); c.roundRect(a, b, d - a, e - b, q); c.stroke() }
  for (const a of X.netDo) R(...a); c.beginPath(); c.arc(1028, 697, 32, 0, 7); c.stroke(); c.beginPath(); c.arc(1192, 697, 22, 0, 7); c.stroke()
  c.strokeStyle = '#4b6f92'; c.lineWidth = 1.6; for (const [a, b, d, e] of KINH) { const o = a === d ? [2.4, 0] : [0, 2.4]; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(a + s * o[0], b + s * o[1]); c.lineTo(d + s * o[0], e + s * o[1]); c.stroke() } } for (const q of [63, 58]) { c.beginPath(); c.ellipse(1185, 425, q, q * 1.12, 0, -Math.PI / 2, 0); c.stroke() } c.beginPath(); c.moveTo(1246, 612); c.lineTo(1246, 792); c.stroke()
  c.fillStyle = '#34302c'; for (const [a, b, d, e] of TUONG) c.fillRect(a, b, d - a, e - b); c.strokeStyle = '#34302c'; c.lineWidth = 6; c.beginPath(); c.ellipse(905, 962, 25, 28, 0, -Math.PI / 2, 0); c.stroke()
  c.strokeStyle = '#8a8178'; c.lineWidth = 1.3; for (const [a, b, d, e] of CUA) { const l = Math.hypot(d - a, e - b); c.beginPath(); if (a === d) { c.moveTo(a, b); c.arc(a, e, l, -Math.PI / 2, 0); c.lineTo(a, e) } else { const len = e < 600 ? -1 : 1; c.moveTo(d, e); c.arc(a, b, l, 0, len * Math.PI / 2, len < 0); c.lineTo(a, b) } c.stroke() }
  c.fillStyle = '#ee6a1f'; c.strokeStyle = '#ee6a1f'; c.lineWidth = 1.6; c.font = '600 17px BVP'; c.textAlign = 'center'; const do_ = (x0, y0, x1, y1, t, quay) => { c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); for (const [x, y] of [[x0, y0], [x1, y1]]) { c.beginPath(); c.arc(x, y, 3, 0, 7); c.fill() } c.save(); c.translate((x0 + x1) / 2, (y0 + y1) / 2); c.rotate(quay); c.fillText(t, 0, -9); c.restore() }
  c.font = '600 21px BVP'; do_(578, 350, 578, 1076, '10,05 m', -Math.PI / 2); do_(595, 1102, 1252, 1102, '8,15 m', 0)
  c.fillStyle = '#34302c'; c.font = '600 17px BVP'; for (const [t, x, y] of X.tenPhong) { c.save(); c.translate(x, y); c.rotate(-Math.PI / 2); const w = c.measureText(t).width; c.fillStyle = 'rgba(245,240,230,.88)'; c.fillRect(-w / 2 - 6, -15, w + 12, 21); c.fillStyle = '#34302c'; c.fillText(t, 0, 0); c.restore() } }
anh.tong.san = await tai(`${M.can}/tong-san.jpg`); const tPhong = await tai(`${M.can}/tong-phong.jpg`)
const tVe = new THREE.CanvasTexture(ve); tVe.colorSpace = THREE.NoColorSpace; tVe.anisotropy = 8
// --- cảnh ---
const s = new THREE.Scene(), h = dungCanHo(); s.add(h.G); h.G.updateMatrixWorld(true)
const tKhung0 = { value: null }
const U = { tA: { value: null }, tN: { value: null }, tB: { value: null }, uP: { value: new THREE.Matrix4() }, uS: { value: 0 }, uO: { value: new THREE.Vector3() }, tV: { value: tVe }, uG: { value: 0 }, uNen: { value: new THREE.Vector3(.91, .9, .88) }, uTr: { value: 0 }, uK: { value: -1 }, tC: { value: null }, uF: { value: 0 }, tK: tKhung0, uD: { value: 0 } }
const VS = `uniform float ro,len;varying vec3 w;void main(){vec4 a=modelMatrix*vec4(position,1.);w=a.xyz;a.y=a.y*ro+len;gl_Position=projectionMatrix*viewMatrix*a;}`
const FS = `uniform sampler2D tA,tN,tB,tV,tC,tK;uniform float uD;uniform float uF;uniform mat4 uP;uniform float uS,la,uG,an,uTr,uK;uniform vec3 uO,uNen;varying vec3 w;
void main(){if(an<.5)discard;vec4 q=uP*vec4(w,1.);vec2 u=clamp(q.xy/q.w*.5+.5,.001,.999);vec3 A=texture2D(tA,u).rgb,F=la>.5?texture2D(tB,u).rgb:mix(texture2D(tN,u).rgb,texture2D(tC,u).rgb,uF);
if(uD>.5&&distance(texture2D(tB,u).rgb,texture2D(tK,u).rgb)<.13)discard;
float d=length(w.xz-uO.xz)+w.y*.35,x=uS-d,k=uK<0.?smoothstep(0.,.3,x):uK;vec3 c=mix(A,F,la>.5?1.:k);if(la<.5&&uK<0.)c+=vec3(1.,.74,.42)*exp(-x*x/.012)*.55;gl_FragColor=vec4(c,1.);}`
{ const q = document.createElement('canvas'); q.width = q.height = 1; const c = q.getContext('2d'), i = anh.tong.xong.image; c.drawImage(i, i.width * .82, i.height * .02, i.width * .15, i.height * .2, 0, 0, 1, 1); const d = c.getImageData(0, 0, 1, 1).data; U.uNen.value.set(d[0] / 255, d[1] / 255, d[2] / 255) }
const mats = [], M1 = (la, rieng = {}) => { const m = new THREE.ShaderMaterial({ uniforms: { ...U, la: { value: la }, ro: { value: 1 }, len: { value: 0 }, an: { value: 1 }, ...rieng }, vertexShader: VS, fragmentShader: FS, side: THREE.DoubleSide }); mats.push(m); return m }
const dsTuong = [], tSan = { value: null }, tTham = { value: null }, uKp = { value: -1 }, mSan = M1(0, { tA: tSan }), mTran = M1(0), tKhung = tKhung0, mKinh = M1(1, { tB: tKhung }), mCua = M1(0)
h.san.traverse((o) => { if (o.isMesh) o.material = mSan }); h.tran.traverse((o) => { if (o.isMesh) o.material = mTran })
h.tuong.children.forEach((o, i) => { const lanhTo = i >= TUONG.length && i < TUONG.length + CUA.length; o.material = M1(0); const b = new THREE.Box3().setFromObject(o).getCenter(new THREE.Vector3()); dsTuong.push([o.material, Math.hypot(b.x - 0, b.z - 7.4), lanhTo]) })
h.kinh.traverse((o) => { if (o.isMesh) { if (o.material.transparent) o.visible = false; else o.material = mKinh } }); h.cua.traverse((o) => { if (o.isMesh) o.material = mCua })
const dsDo = h.do.children.map((p) => { const m = p.name.startsWith('tham') ? M1(1, { tB: tTham }) : /^(bep|tu-)/.test(p.name) ? M1(1, { tB: tKhung }) : M1(1), la = p.name === 'ban-an' ? M1(1, { uD: { value: 1 }, an: m.uniforms.an, len: m.uniforms.len }) : null; p.traverse((o) => { if (o.isMesh) { if (o.material.transparent) o.visible = false; else o.material = la && o.geometry.type === 'SphereGeometry' ? la : m } }); return { p, m, tham: p.name.startsWith('tham'), ten: p.name } })
const roi1 = dsDo.filter((o) => !(X.coSan || []).includes(o.ten)) // đồ gắn liền (tủ bếp, tủ âm tường, thiết bị tắm) có từ lúc hoàn thiện, không thả xuống nữa
// phông xa: chiếu ảnh thẳng theo góc nhìn của ảnh
const phong = new THREE.Mesh(new THREE.SphereGeometry(60, 40, 24), M1(0, { uK: uKp })); phong.position.set(4, 0, 5); s.add(phong)
const dat = new THREE.Mesh(new THREE.PlaneGeometry(90, 90), new THREE.ShaderMaterial({ uniforms: { ...U, tA: { value: tPhong }, tN: { value: tPhong } }, vertexShader: 'varying vec3 w;void main(){vec4 a=modelMatrix*vec4(position,1.);w=a.xyz;gl_Position=projectionMatrix*viewMatrix*a;}', fragmentShader: 'uniform sampler2D tA,tN;uniform mat4 uP;uniform vec3 uNen,uO;uniform float uTr,uS;varying vec3 w;void main(){vec4 q=uP*vec4(w,1.);vec2 u=q.xy/q.w*.5+.5;vec2 e=smoothstep(0.,.12,min(u,1.-u));float x=uS-length(w.xz-uO.xz);vec3 c=mix(texture2D(tA,clamp(u,.001,.999)).rgb,texture2D(tN,clamp(u,.001,.999)).rgb,smoothstep(0.,.3,x));gl_FragColor=vec4(mix(uNen,c,uTr*e.x*e.y),1.);}' })); dat.rotation.x = -Math.PI / 2; dat.position.y = -.26; s.add(dat)
const giay = new THREE.Mesh(new THREE.PlaneGeometry(760 / 80.6, 830 / 72.2), new THREE.ShaderMaterial({ uniforms: { t: { value: tVe }, uL: { value: 0 }, uX: { value: 0 }, uO: { value: new THREE.Vector3(0, 0, 7.4) } }, transparent: true, vertexShader: 'varying vec2 u;varying vec3 w;void main(){u=uv;vec4 a=modelMatrix*vec4(position,1.);w=a.xyz;gl_Position=projectionMatrix*viewMatrix*a;}', fragmentShader: 'uniform sampler2D t;uniform float uL,uX;uniform vec3 uO;varying vec2 u;varying vec3 w;void main(){vec3 c=texture2D(t,u).rgb;float d=length(w.xz-uO.xz),k=smoothstep(0.,.5,uL-d);vec3 p=vec3(.961,.941,.902);c=mix(p,c,k);c+=vec3(.93,.42,.12)*exp(-pow((uL-d)/.12,2.))*(1.-c)*.9*step(uL,20.);float m=1.-smoothstep(0.,.4,uX-d);if(m<.01)discard;gl_FragColor=vec4(c,m);}' })); giay.rotation.x = -Math.PI / 2; giay.position.set((543 + 380 - 595) / 80.6, .012, (298 + 415 - 350) / 72.2); s.add(giay)
// --- máy quay ---
const cam = new THREE.PerspectiveCamera(30, W / H, .05, 200), gc = new THREE.PerspectiveCamera(30, TI, .05, 200)
function chieu(ten) { const q = GOC[ten], a = anh[ten]; gc.fov = q.fov; gc.position.set(...q.mat); gc.lookAt(...q.nhin); gc.updateProjectionMatrix(); gc.updateMatrixWorld(true); U.uP.value.multiplyMatrices(gc.projectionMatrix, gc.matrixWorldInverse); U.tA.value = a.tho; tSan.value = a.san || a.tho; tTham.value = a.tham; tKhung.value = a.khung; U.tN.value = a.nen; U.tC.value = a.cuoi; U.tB.value = a.xong }
const roi = (f, cao) => { f = cl(f); if (f <= 0) return cao; const q = f < .62 ? 1 - (f / .62) ** 2 : 0; return cao * q + (f > .62 ? .05 * Math.sin((f - .62) / .38 * Math.PI) * (1 - f) * 2 : 0) }
const G0 = GOC.tong, off = new THREE.Vector3(...G0.mat).sub(new THREE.Vector3(...G0.nhin)), sp = new THREE.Spherical().setFromVector3(off)
function mayTong(a, da, dr) { const q = new THREE.Spherical(sp.radius * dr, mix(.02, sp.phi, a), mix(Math.PI / 2, sp.theta, a) + da), v = new THREE.Vector3().setFromSpherical(q); cam.fov = 30; cam.setViewOffset(W, H, -170, 0, W, H); const n = new THREE.Vector3(mix(3.95, G0.nhin[0], a), G0.nhin[1], mix(5.05, G0.nhin[2], a)); cam.position.copy(v.add(n)); cam.lookAt(n) }
function veTong(t) { // t: giây trong phim
  chieu('tong'); h.tran.visible = phong.visible = false; dat.visible = true
  const a = ease((t - B.nghieng) / 2.6), cuoi = t >= B.lai; mayTong(cuoi ? 1 : a, (cuoi ? .03 * Math.sin((t - B.lai) * .5) - .06 + .02 * (t - B.lai) : .055 * Math.sin((t - B.nghieng - 2.6) * .32) * ease((t - B.nghieng - 2.6) / 2)), cuoi ? 1.05 - .012 * (t - B.lai) : mix(1.1, 1.06, a) - .05 * ease((t - B.do) / 9) + .16 * Math.pow(1 - Math.min(1, Math.max(0, (t - B.dau) / (B.nghieng - B.dau))), 1.5) - .014 * Math.pow(Math.max(0, t - B.do - 8), 1.3))
  U.uTr.value = cuoi ? 1 : ease((t - B.nghieng - 1.6) / 1.2); giay.visible = !cuoi && t < B.tuong + 2.4; giay.material.uniforms.uL.value = (t - B.ve) * 4.6; giay.material.uniforms.uX.value = (t - B.tuong + .5) * 5.2
  U.uO.value.set(0, 0, 7.4); U.uS.value = cuoi ? 99 : (t - B.xong) * 3.4 - .5
  const T = cuoi ? 99 : t; mSan.uniforms.an.value = T > B.nghieng ? 1 : 0; for (const [m, d, l] of dsTuong) { const v = out((T - B.tuong - d * .46 - (l ? 1.5 : 0)) / (l ? .8 : 2.1)); m.uniforms.ro.value = l ? 1 : Math.max(v, .0015); m.uniforms.len.value = l ? (1 - v) * .9 : 0; m.uniforms.an.value = v > .004 ? 1 : 0 }
  const vk = out((T - B.xong - 1.6) / 1.3); mKinh.uniforms.ro.value = Math.max(vk, .002); mKinh.uniforms.an.value = vk > .01 ? 1 : 0; const vc = T - B.xong - 1.2; mCua.uniforms.an.value = vc > 0 ? 1 : 0; mCua.uniforms.ro.value = Math.max(.002, out(vc / 1))
  U.uF.value = ease((T - B.do - (dsDo.length + 1) * X.nhipDo - .3) / .5)
  dsDo.forEach((o, i0) => { const j = roi1.indexOf(o), i = Math.round(j * (dsDo.length - 1) / (roi1.length - 1)); o.p.visible = j >= 0; if (j < 0) return; const f = (T - B.do - (i + (o.tham ? 2.2 : 0)) * X.nhipDo) / .62; o.m.uniforms.an.value = f > 0 ? 1 : 0; o.m.uniforms.len.value = o.tham ? 0 : roi(f, 2.4) })
  r.setClearColor(new THREE.Color().setRGB(...U.uNen.value.toArray()), 1); r.render(s, cam)
}
const tam = new THREE.Vector3(), F0 = new THREE.Vector3(), R0 = new THREE.Vector3()
function vePhong(q, u, L) { // u: giây trong phòng, L: độ dài
  chieu(q.goc); const g0 = GOC[q.goc]; h.tran.visible = phong.visible = true; dat.visible = giay.visible = false; U.uTr.value = 1
  F0.set(...g0.nhin).sub(tam.set(...g0.mat)).normalize(); R0.crossVectors(F0, cam.up).normalize(); const k = ease(u / L) * .55 + (u / L) * .45, [t0, t1, n0, n1] = q.di
  cam.fov = g0.fov * .9 * mix(1, q.thu ?? 1, k); cam.clearViewOffset(); cam.position.set(...g0.mat).addScaledVector(F0, mix(t0, t1, k)).addScaledVector(R0, mix(n0, n1, k)); cam.lookAt(...g0.nhin)
  for (const m of mats) { m.uniforms.ro.value = 1; m.uniforms.len.value = 0; m.uniforms.an.value = 1 }
  mKinh.uniforms.an.value = mCua.uniforms.an.value = u > q.song + .5 ? 1 : 0
  U.uO.value.set(g0.mat[0], 0, g0.mat[2]); U.uS.value = (u - q.song) * 4.2; U.uF.value = (q.cuoi ?? 1) * ease((u - q.song - .75 - (q.do.length - 1) * q.nhip - .35) / .4); uKp.value = ease((u - q.song - .55) / .5)
  dsDo.forEach((o) => { o.p.visible = !(q.an || []).includes(o.ten); const i = q.do.indexOf(o.ten === 'ghe-an' ? 'ban-an' : o.ten), f = i < 0 ? (u > q.song + 1.4 ? 9 : 0) : (u - q.song - .75 - i * q.nhip) / .5; o.m.uniforms.an.value = f > 0 ? 1 : 0; o.m.uniforms.len.value = i < 0 || o.tham ? 0 : roi(f, /ghe-don|-an$/.test(o.ten) && o.ten !== 'den-an' ? .28 : 1.15) })
  r.setClearColor('#cfe0ee', 1); r.render(s, cam)
}
// --- chữ ---
const tieu = X.buoc.map((b) => el('left:88px;top:84px', `<div class="to" style="font-size:66px;line-height:1.08;color:#2b2724">${b.to}</div><div class="nho" style="font-size:30px;margin-top:12px;color:#5b524a;line-height:1.4">${b.nho}</div>`))
const ten = X.phong.map((q) => el('left:88px;bottom:96px', `<div class="to sh" style="font-size:88px;line-height:1.08;text-shadow:0 2px 26px rgba(10,14,20,.65)">${q.to}</div><div class="nho sh" style="font-size:36px;margin-top:12px;text-shadow:0 1px 16px rgba(10,14,20,.75)">${q.nho}</div>`))
const nhoVe = document.createElement('canvas'); nhoVe.width = 460; nhoVe.height = 502; const nv = nhoVe.getContext('2d'), khung = el('right:64px;top:56px;width:252px;height:273px;border-radius:22px;overflow:hidden;box-shadow:0 18px 50px rgba(10,14,20,.35);border:3px solid rgba(255,255,255,.85)'); nhoVe.style.cssText = 'width:100%;height:100%;display:block'; khung.append(nhoVe)
function veNho(q) { const k = 460 / 760, px = (x) => (x * 80.6 + 595 - 543) * k, pz = (z) => (z * 72.2 + 350 - 298) * k; nv.drawImage(ve, 0, 0, 460, 502); const v = X.vung[q.goc]; nv.fillStyle = 'rgba(238,106,31,.34)'; nv.fillRect((v[0] - 543) * k, (v[1] - 298) * k, (v[2] - v[0]) * k, (v[3] - v[1]) * k); const x = px(cam.position.x), y = pz(cam.position.z), a = Math.atan2(F0.z * 72.2, F0.x * 80.6); nv.fillStyle = 'rgba(238,106,31,.55)'; nv.beginPath(); nv.moveTo(x, y); nv.arc(x, y, 62, a - .5, a + .5); nv.fill(); nv.fillStyle = '#ee6a1f'; nv.strokeStyle = '#fff'; nv.lineWidth = 4; nv.beginPath(); nv.arc(x, y, 10, 0, 7); nv.fill(); nv.stroke() }
const so = el('left:88px;top:84px', `<div class="nho" style="font-size:32px;color:#5b524a">Diện tích thông thuỷ</div><div class="to" style="font-size:104px;line-height:1.1;color:#2b2724">72,8 m²</div><div class="nho" style="font-size:30px;color:#5b524a;margin-top:6px">Tim tường 81,6 m²</div>`)
window.xayCan = (t) => { // trả về true nếu đã vẽ kín khung
  X.buoc.forEach((b, i) => hien(tieu[i], t, b.tu, b.den, 22, .5)); X.phong.forEach((q, i) => hien(ten[i], t, q.t + .5, q.t + q.dai - .55, 24, .5)); hien(so, t, B.lai + .5, B.het - .3)
  const c = X.phong.find((q) => t >= q.t && t < q.t + q.dai); khung.style.opacity = c ? 1 : 0
  const nhan_ = document.querySelector('.src'), sang = t >= B.dau && t < B.het && !c; nhan_.style.color = sang ? '#4a423b' : ''; nhan_.style.textShadow = sang ? 'none' : ''
  if (t < B.dau || t >= B.het) return false
  const inq = X.phong[0].t, cn = X.phong.at(-1), outq = cn.t + cn.dai
  if (c) { vePhong(c, t - c.t, c.dai); veNho(c) } else veTong(t)
  g.globalAlpha = 1; g.drawImage(r.domElement, 0, 0)
  // lướt sang phòng kế: phóng nhanh kèm nhoè và chớp sáng nhẹ
  const diem = [...X.phong.map((q) => q.t), outq]; for (const d of diem) { const v = 1 - Math.abs(t - d) / .26; if (v > 0) { const n = 7, e = v * v; for (let i = 1; i <= n; i++) { const z = 1 + e * .16 * i / n; g.globalAlpha = 1 / (i + 1); g.drawImage(r.domElement, W / 2 * (1 - z), H / 2 * (1 - z), W * z, H * z) } g.globalAlpha = 1; g.fillStyle = `rgba(255,246,232,${e * .55})`; g.fillRect(0, 0, W, H) } }
  if (c) { const q = g.createLinearGradient(0, H * .55, 0, H); q.addColorStop(0, 'rgba(8,10,14,0)'); q.addColorStop(1, 'rgba(8,10,14,.5)'); g.fillStyle = q; g.fillRect(0, 0, W, H) }
  const vao = 1 - ease((t - B.dau) / .5); if (vao > 0) { g.fillStyle = `rgba(245,240,230,${vao})`; g.fillRect(0, 0, W, H) }
  return true
}
window.XAY = true
