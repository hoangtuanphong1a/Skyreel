// Hành tinh tí hon: thành phố phẳng cuộn tròn lại thành một quả cầu nhỏ rồi quay.
import { T, SPEC, $, C, nha, nuocCanvas, laNuoc, ROADS, GREEN, RW, duong, canvas, khung3D, phongSang, nang, mayQuay, curve, cl, mix, ease, seed, texCanvas, V, chu } from './chung.js'
const { R, S, cam } = khung3D({ fov: 34 }), [CX, CN] = SPEC.tam, RM = 2900, RF = RM / Math.PI, r = seed(23), pick = (a) => a[Math.floor(r() * a.length)]
const uR = V(1e5), uC = V(1), BEND = `uniform float uR,uC;vec3 bend(vec3 p){float d=length(p.xz)+1e-4,a=min(d/uR,3.14159),h=uR+p.y;vec2 q=p.xz/d;return vec3(q.x*sin(a)*h,cos(a)*h-uR,q.y*sin(a)*h);}
vec3 bendN(vec3 p,vec3 n){float d=length(p.xz)+1e-4,a=min(d/uR,3.14159);vec3 k=vec3(p.x/d,0.,p.z/d);float nr=dot(n,k);vec3 t=n-k*nr-vec3(0.,n.y,0.);return t+k*(nr*cos(a)+n.y*sin(a))+vec3(0.,n.y*cos(a)-nr*sin(a),0.);}\n`
const cong = (m) => { m.onBeforeCompile = (s) => { s.uniforms.uR = uR; s.uniforms.uC = uC; s.vertexShader = BEND + '\n' + s.vertexShader.replace('#include <beginnormal_vertex>', 'vec3 objectNormal=bendN(position,normal);').replace('#include <begin_vertex>', 'vec3 transformed=bend(vec3(position.x,position.y*uC,position.z));') }; return m }
const them = (g, m) => { const o = new T.Mesh(g, cong(m)); o.customDepthMaterial = cong(new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking })); o.castShadow = o.receiveShadow = true; o.frustumCulled = false; tinh.add(o); return o }
const tinh = new T.Group(); S.add(tinh) // gốc toạ độ của nhóm là mặt đất ở tâm, tâm quả cầu ở y = -uR
// tranh mặt đất
const W = 4096, k = W / (2 * RM), box = [CX - RM, CN - RM, CX + RM, CN + RM], c = canvas(W, W), g = c.getContext('2d'), X = (x) => (x - box[0]) * k, Y = (n) => (box[3] - n) * k
g.fillStyle = '#c3e08a'; g.fillRect(0, 0, W, W); for (let i = 0; i < 700; i++) { g.fillStyle = r() < .5 ? 'rgba(160,208,110,.35)' : 'rgba(226,232,170,.4)'; g.beginPath(); g.ellipse(r() * W, r() * W, 30 + r() * 110, 30 + r() * 80, r() * 3, 0, 7); g.fill() }
g.fillStyle = '#7cc46a'; for (const q of GREEN) { duong(g, q[2], X, Y, 1); g.fill() }
{ const n = nuocCanvas(box, W, W, '#38b6d8'), s = nuocCanvas(box, W / 2, W / 2, '#f6e2ae'); g.filter = 'blur(5px)'; for (const [a, b] of [[14, 0], [-14, 0], [0, 14], [0, -14], [10, 10], [-10, 10], [10, -10], [-10, -10]]) g.drawImage(s, a, b, W, W); g.filter = 'none'; g.drawImage(n, 0, 0)
  const l = nuocCanvas(box, W / 4, W / 4, '#1c8fc4'), e = canvas(W / 4, W / 4), h = e.getContext('2d'); h.filter = 'blur(14px)'; h.drawImage(l, 0, 0); h.globalCompositeOperation = 'destination-in'; h.filter = 'none'; h.drawImage(l, 0, 0); g.globalAlpha = .75; g.drawImage(e, 0, 0, W, W); g.globalAlpha = 1 }
g.lineCap = g.lineJoin = 'round'; for (const q of ROADS) { duong(g, q[2], X, Y); g.lineWidth = (RW[q[0]] + 4) * k * 1.15; g.strokeStyle = '#f4f1e4'; g.stroke() } for (const q of ROADS) if (RW[q[0]] > 10) { duong(g, q[2], X, Y); g.lineWidth = RW[q[0]] * k; g.strokeStyle = '#7d8794'; g.stroke() }
{ const G = new T.BufferGeometry(), pos = [], nor = [], uv = [], ix = [], A = 220, B = 150; for (let j = 0; j <= B; j++) for (let i = 0; i <= A; i++) { const a = i / A * Math.PI * 2, d = j / B * RM, x = Math.cos(a) * d, z = Math.sin(a) * d; pos.push(x, 0, z); nor.push(0, 1, 0); uv.push(.5 + x / 2 / RM, .5 - z / 2 / RM); if (i < A && j < B) { const q = j * (A + 1) + i; ix.push(q, q + 1, q + A + 1, q + 1, q + A + 2, q + A + 1) } }
  G.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); G.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); G.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); G.setIndex(ix)
  them(G, new T.MeshStandardMaterial({ map: texCanvas(c), roughness: .75, side: T.DoubleSide })) }
// nhà màu kẹo
const MAI = ['#ff8a6b', '#ff6f61', '#ffb35c', '#f7d06b', '#7fd1c7', '#9db8f2', '#f59bb6'].map((q) => new T.Color(q)), TU = ['#fff6e6', '#ffeedd', '#f4f7fb', '#fde9ef'].map((q) => new T.Color(q)), KI = ['#bfe6f5', '#d8ecf7', '#ffffff', '#ffd9c7'].map((q) => new T.Color(q)), kc = (b) => Math.hypot(b.x - CX, b.n - CN)
const list = nha(box, 110).filter((b) => kc(b) < RM * .93 && !laNuoc(b.x, b.n)); for (const b of list) { b.ring = b.ring.map(([x, n]) => [x - CX, n - CN]); b.x -= CX; b.n -= CN }
const nm = new T.MeshStandardMaterial({ vertexColors: true, roughness: .55 }), nhaM = them(khoiNha2(), nm)
function khoiNha2() { return khoi(list, { mau: (b) => b.h > 40 ? [pick(KI), pick(KI)] : [pick(TU), pick(MAI)], cao: (b) => b.h > 40 ? b.h * 1.5 : 9 + b.h * 1.5 }) }
import { khoiNha as khoi } from './chung.js'
// cửa sổ
{ const cu = nm.onBeforeCompile; nm.onBeforeCompile = (s) => { cu(s); s.vertexShader = 'attribute vec4 aC;varying vec3 vW;\n' + s.vertexShader.replace('#include <fog_vertex>', '#include <fog_vertex>\nvW=vec3(uv,aC.z);'); s.fragmentShader = 'varying vec3 vW;\n' + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\nif(vW.x>=0.){vec2 q=vec2(vW.x/9.,vW.y/10.),f=fract(q),w=fwidth(q);float a=step(.24,f.x)*step(f.x,.76)*step(.25,f.y)*step(f.y,.75);a=mix(a,.26,smoothstep(.35,.9,max(w.x,w.y)));diffuseColor.rgb*=mix(vec3(1.),vec3(.45,.62,.8),a);}') } ; nm.defines = { USE_UV: '' } }
// cây tròn, gộp vào một lưới để cong theo mặt đất
{ const base = new T.IcosahedronGeometry(1, 1).attributes.position, pos = [], nor = [], col = [], mc = ['#4faa4c', '#6cc04f', '#3a9a58', '#8bcf5b'].map((q) => new T.Color(q)); const cay = C.trees.map((q) => [q[0] - CX, q[1] - CN, 9 + 6 * r()]); for (let i = 0; i < 2600; i++) { const a = r() * 6.283, d = RM * .97 * Math.sqrt(r()), x = Math.cos(a) * d, n = Math.sin(a) * d; if (!laNuoc(x + CX, n + CN) && xanh(x, n)) cay.push([x, n, 11 + 10 * r()]) }
  for (const [x, n, s] of cay) { if (Math.hypot(x, n) > RM * .97) continue; const q = pick(mc); for (let i = 0; i < base.count; i++) { const a = base.getX(i), b = base.getY(i), e = base.getZ(i); pos.push(x + a * s, s * 1.1 + b * s * 1.15, -n + e * s); nor.push(a, b, e); col.push(q.r, q.g, q.b) } }
  const G = new T.BufferGeometry(); G.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); G.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); G.setAttribute('color', new T.Float32BufferAttribute(col, 3)); them(G, new T.MeshStandardMaterial({ vertexColors: true, roughness: .8 })) }
function xanh(x, n) { xanh.p ??= g.getImageData(0, 0, W, W).data; const i = ((Y(n + CN) | 0) * W + (X(x + CX) | 0)) * 4, p = xanh.p; return p[i + 1] > p[i] + 8 && p[i + 1] > p[i + 2] + 30 && !list.some((b) => Math.abs(b.x - x) < 26 && Math.abs(b.n - n) < 26) }
// mây bông, máy bay quay quanh
const may = [], mm = new T.MeshStandardMaterial({ color: '#ffffff', roughness: 1, emissive: '#8fa6c8', emissiveIntensity: .22 })
for (let i = 0; i < 9; i++) { const o = new T.Group(), q = new T.Group(), n = 5 + (r() * 3 | 0); for (let j = 0; j < n; j++) { const m = new T.Mesh(new T.IcosahedronGeometry(1, 3), mm), s = 46 + 50 * r() * (1 - Math.abs(j / (n - 1) - .5)); m.scale.set(s * 1.25, s * .85, s); m.position.set((j - (n - 1) / 2) * 36, r() * 18, (r() - .5) * 50); m.castShadow = true; q.add(m) } q.position.y = RF + 330 + r() * 150; o.add(q); o.rotation.set(r() * 6.28, r() * 6.28, r() * 6.28); S.add(o); may.push({ o, v: .16 + r() * .14 }) }
const mb = new T.Group(), mb2 = new T.Group(), tr = new T.MeshStandardMaterial({ color: '#ffffff', roughness: .35 }), doM = new T.MeshStandardMaterial({ color: '#ff5a4a', roughness: .4 }), them2 = (ge, m, p, s = [1, 1, 1]) => { const o = new T.Mesh(ge, m); o.position.set(...p); o.scale.set(...s); o.castShadow = true; mb2.add(o) }
them2(new T.CapsuleGeometry(15, 110, 8, 16).rotateZ(Math.PI / 2), tr, [0, 0, 0]); them2(new T.BoxGeometry(34, 5, 170), tr, [2, -2, 0]); them2(new T.BoxGeometry(20, 4, 62), doM, [-60, 5, 0]); them2(new T.BoxGeometry(24, 40, 5), doM, [-62, 22, 0]); mb2.position.y = RF + 400; mb.add(mb2); S.add(mb)
// trời
const tc = canvas(270, 480), tg = tc.getContext('2d'), gr = tg.createLinearGradient(0, 0, 0, 480); [[0, '#6f8fe0'], [.4, '#a9b8f0'], [.68, '#f3c6d8'], [1, '#ffd9b0']].forEach((q) => gr.addColorStop(...q)); tg.fillStyle = gr; tg.fillRect(0, 0, 270, 480); S.background = texCanvas(tc)
S.environment = phongSang(R, [[0, 9, 0, 8, 8, 3, '#fff6ea'], [-8, 3, 4, 6, 6, 1.6, '#ffd9c0']], '#a8b6e6', .75); S.environmentIntensity = .7
const L = nang(S, { sang: 3, mau: '#fff0d6', huong: [-.55, .62, .62], tam: [0, 0, 0], r: 1900, xa: 5000, bias: -.0008, nb: 4 })
$('heads').style.textShadow = '0 5px 26px rgba(50,60,130,.55)'; $('src').style.textShadow = '0 1px 6px rgba(50,50,90,.7)'; $('src').style.opacity = .95
const kc1 = curve([[0, 0], [.5, .06], [2.7, 1], [6, 1]]), kd = curve([[0, 2300], [1.2, 3700], [2.9, 6900], [6, 6200]]), kp = curve([[0, 38], [2.7, 22], [6, 14]]), kh = curve([[0, -26], [6, -4]]), kq = curve([[0, 0], [2, .06], [6, 1.5]]), kn = curve([[0, 0], [2.6, .35], [6, .75]])
window.seek = (t) => {
  const f = kc1(t); uR.value = 1 / mix(1 / 40000, 1 / RF, f); uC.value = 1 + .25 * f
  const tam = ease(f); tinh.position.set(0, 0, 0); tinh.rotation.set(0, 0, 0)
  const cy = -uR.value, tq = new T.Quaternion().setFromEuler(new T.Euler(kn(t) * f, 0, kq(t) * .75 * f, 'ZXY')), v = new T.Vector3(0, -cy, 0).applyQuaternion(tq); tinh.quaternion.copy(tq); tinh.position.set(v.x, v.y + cy, v.z) // quay quanh tâm quả cầu; nhân f vì lúc còn phẳng tâm ở rất xa, quay một chút là trượt cả cây số
  const y = mix(0, -RF, ease((t - .5) / 2)); may.forEach((m, i) => { m.o.position.y = -RF; m.o.rotateZ(0); m.q ??= m.o.quaternion.clone(); m.o.quaternion.copy(m.q).premultiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(.3, 1, .15).normalize(), t * m.v)); m.o.scale.setScalar(mix(2.6, 1, ease((t - .8) / 2))); m.o.visible = t > 1.2; m.o.children[0].scale.setScalar(ease((t - 1.6 - i * .07) / .7) + .001) })
  mb.position.y = -RF; mb.rotation.set(.35, .3, 2.1 - t * .62); mb.visible = t > 1.8
  L.position.set(0, y, 0).addScaledVector(new T.Vector3(-.55, .62, .62).normalize(), 5000); L.target.position.set(0, y, 0)
  mayQuay(cam, [0, y + 40 * tam, 0], kd(t), kp(t), kh(t)); cam.far = 60000; cam.updateProjectionMatrix(); R.render(S, cam); chu(t)
}
