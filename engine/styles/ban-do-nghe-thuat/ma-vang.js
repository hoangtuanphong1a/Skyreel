// spec: tam; nơi có tháp rất cao thì thêm xa (khoảng cách máy lúc đầu), nhinCao (độ cao điểm nhìn), caoNha (hệ số kéo cao nhà).
// Bản đồ mạ vàng: vàng lỏng chảy theo phố trên nền đá đen, kết lại thành một bức tranh có khung.
import { T, SPEC, $, el, C, nha, khoiNha, nuocCanvas, ROADS, RW, duong, canvas, khung3D, phongSang, nang, mayQuay, curve, cl, mix, ease, out, seed, texCanvas, COM, V, chu } from './chung.js'
const { R, S, cam } = khung3D({ fov: 34, tone: T.ACESFilmicToneMapping }), [CX, CN] = SPEC.tam, WX = 3300, WN = 5600, box = [CX - WX / 2, CN - WN / 2, CX + WX / 2, CN + WN / 2]
const W = 3072, H = Math.round(W * WN / WX), k = W / WX, X = (x) => (x - box[0]) * k, Y = (n) => (box[3] - n) * k
// R: đường (vàng), G: nước, B: đường đã làm nhoè để tạo gờ nổi
const c = canvas(W, H), g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'lighter'; g.lineCap = g.lineJoin = 'round'; g.strokeStyle = '#f00'
const w0 = { 20: 17, 19: 16, 16: 12, 11: 7, 7: 3.6, 6: 3 }; for (const q of ROADS) { duong(g, q[2], X, Y); g.lineWidth = w0[RW[q[0]]] * k; g.stroke() }
const bl = canvas(W, H), b = bl.getContext('2d'); b.filter = 'blur(2.5px)'; b.drawImage(c, 0, 0); b.filter = 'none'; { const d = b.getImageData(0, 0, W, H), p = d.data; for (let i = 0; i < p.length; i += 4) { p[i + 2] = p[i]; p[i] = p[i + 1] = 0 } b.putImageData(d, 0, 0) }
g.drawImage(bl, 0, 0); g.drawImage(nuocCanvas(box, W, H, '#00ff00'), 0, 0)
const U = { tR: V(texCanvas(c, false)), uF: V(0), uT: V(0), uB: V(new T.Vector4(...box)), uL: V(0) }
const env = phongSang(R, [[0, 8, -6, 14, 4, 3.6, '#ffe2ae'], [-9, 4, 2, 3, 9, 6, '#ffd9a0'], [9, 5, 3, 2, 8, 5, '#ffe9c8'], [0, 9, 6, 6, 2, 3, '#ffdca0']], '#3b2b17', 1, .12); S.environment = env
const F = `${COM}uniform sampler2D tR;uniform float uF,uT,uL;uniform vec4 uB;float lan(vec2 p){return length(p*vec2(1.,.62))+ (vn(p*.004)-.5)*420.;}`
const dat = new T.MeshPhysicalMaterial({ color: '#fff', roughness: .3, metalness: 0, envMapIntensity: 1, specularIntensity: .22 })
dat.onBeforeCompile = (s) => {
  Object.assign(s.uniforms, U); s.vertexShader = 'varying vec3 vP;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvP=position;')
  s.fragmentShader = 'varying vec3 vP;' + F + '\n' + s.fragmentShader
    .replace('#include <color_fragment>', `vec2 pm=vec2(vP.x,-vP.z);vec2 uu=pm/(uB.zw-uB.xy)+.5;vec4 rd=texture2D(tR,uu);float la=lan(pm),den=smoothstep(0.,60.,uF-la);
float vang=smoothstep(.35,.62,rd.r)*den;float nc=rd.g*smoothstep(0.,160.,uF-la+300.);
float v1=fb(pm*.0021+fb(pm*.004)*1.6),van=pow(1.-abs(v1*2.-1.),26.)*.5+pow(1.-abs(fb(pm*.006+9.)*2.-1.),40.)*.25;
vec3 da=vec3(.012,.012,.015)+van*vec3(.30,.24,.15)*(1.-rd.g);vec3 nu=vec3(.004,.012,.018);
float bo=smoothstep(.02,.3,rd.g)*smoothstep(.98,.7,rd.g)*den;vang=max(vang*(1.-rd.g*0.),bo*.9);
diffuseColor.rgb=mix(mix(da,nu,rd.g),vec3(1.,.60,.23),vang);`)
    .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(mix(.55,.22,rd.g),.24+.1*vn(pm*.12),vang);')
    .replace('#include <metalnessmap_fragment>', 'float metalnessFactor=vang;')
    .replace('#include <normal_fragment_maps>', `{vec2 e=vec2(1.6)/(uB.zw-uB.xy);float a=texture2D(tR,uu+vec2(e.x,0.)).b-texture2D(tR,uu-vec2(e.x,0.)).b,d2=texture2D(tR,uu+vec2(0.,e.y)).b-texture2D(tR,uu-vec2(0.,e.y)).b;
vec2 so=vec2(vn(pm*.02+uT*.5)-.5,vn(pm*.023-uT*.4+5.)-.5)*.055*rd.g*(1.-vang);vec3 nw=normalize(vec3(-a*1.1*vang-so.x,1.,d2*1.1*vang+so.y));normal=normalize((viewMatrix*vec4(nw,0.)).xyz);}`)
    
    .replace('#include <emissivemap_fragment>', `float mt=exp(-abs(uF-la-40.)/70.)*smoothstep(.2,.6,rd.r);totalEmissiveRadiance+=vec3(1.,.42,.08)*mt*3.2;totalEmissiveRadiance+=vec3(1.,.55,.18)*vang*.10;`)
}
const m0 = new T.Mesh(new T.PlaneGeometry(WX, WN).rotateX(-Math.PI / 2), dat); m0.receiveShadow = true; S.add(m0)
// nhà: thấp là sơn mài đen viền vàng, cao là khối vàng
const list = nha(box, 70); for (const q of list) { q.ring = q.ring.map(([x, n]) => [x - CX, n - CN]); q.x -= CX; q.n -= CN }
const den = new T.Color('#0d0c0e'), vang = new T.Color(1, .62, .22), cao = (q) => q.h * (q.h > 38 ? SPEC.caoNha || 1.35 : 1.15), la = (q) => q.h > 38
const GR = 'attribute vec4 aC;varying vec3 vK;' + F.replace('uniform sampler2D tR;', '') + 'float moc(){float x=clamp((uF-lan(vec2(aC.x,-aC.y))-160.-aC.w*160.)/420.,0.,1.)-1.;return max(0.,1.+2.5*x*x*x+1.5*x*x);}'
const G = khoiNha(list, { cao, mau: (q) => la(q) ? [vang, vang] : [den, den] }), nm = new T.MeshPhysicalMaterial({ vertexColors: true, roughness: .32, metalness: 1, clearcoat: .12, clearcoatRoughness: .3 })
const moc = (s) => { Object.assign(s.uniforms, U); s.vertexShader = GR + '\n' + s.vertexShader.replace('#include <begin_vertex>', 'float gg=moc();vec3 transformed=position;transformed.y=position.y*gg-(gg<.01?6.:0.);vK=vec3(uv.x,position.y,aC.z);') }
nm.onBeforeCompile = (s) => { moc(s); s.fragmentShader = 'varying vec3 vK;\n' + s.fragmentShader.replace('#include <metalnessmap_fragment>', `float metalnessFactor=smoothstep(.1,.5,diffuseColor.r);if(vK.x>=0.){float f=abs(fract(vK.y/8.)-.5)*2.,w=fwidth(vK.y/8.);float l=smoothstep(.62,.72,f)*(1.-smoothstep(.4,1.,w));if(metalnessFactor>.5){diffuseColor.rgb*=mix(1.,.12,l);}}`).replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=diffuseColor.rgb*metalnessFactor*.16;') }; nm.defines = { USE_UV: '' }
const nh = new T.Mesh(G, nm); nh.castShadow = nh.receiveShadow = true; nh.frustumCulled = false; const dm = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking }); dm.onBeforeCompile = moc; dm.defines = { USE_UV: '' }; nh.customDepthMaterial = dm; S.add(nh)
{ const p = [], a = [], r = seed(11); for (const q of list) { const h = cao(q), s = r(); r(); q.ring.forEach((v, i) => { const e = q.ring[(i + 1) % q.ring.length]; for (const u of [v, e]) { p.push(u[0], h + .5, -u[1]); a.push(q.x, -q.n, h, s) } }) }
  const L = new T.BufferGeometry(); L.setAttribute('position', new T.Float32BufferAttribute(p, 3)); L.setAttribute('aC', new T.Float32BufferAttribute(a, 4))
  const l = new T.LineSegments(L, new T.ShaderMaterial({ uniforms: { ...U }, transparent: true, vertexShader: GR + 'varying float vG,vD;varying vec3 vP;void main(){float gg=moc();vG=gg;vK=vec3(0.);vec3 p=position;p.y=p.y*gg+.4;vP=p;vec4 q=modelViewMatrix*vec4(p,1.);vD=-q.z;gl_Position=projectionMatrix*q;}', fragmentShader: 'uniform float uL;varying float vG,vD;varying vec3 vP;void main(){if(vG<.02)discard;float s=exp(-abs(vP.x*.7+vP.z*.7-uL)/260.);gl_FragColor=vec4(vec3(1.,.63,.25)*(.62+1.7*s),.85*smoothstep(7500.,2500.,vD)+.12);\n#include <colorspace_fragment>\n}' })); l.frustumCulled = false; S.add(l) }
const L1 = nang(S, { sang: 2.2, mau: '#ffe2b0', huong: [-.6, .62, -.3], r: 2300, xa: 5000, bias: -.0008, nb: 2 }), L2 = new T.PointLight('#ffdf9e', 0, 0, 1); S.add(L2); S.background = new T.Color('#050506'); S.fog = new T.Fog('#050506', 3000, 9000)
// quầng sáng quanh chỗ vàng chói
const gc = canvas(270, 480), gg = gc.getContext('2d'); gc.style.cssText = 'position:absolute;inset:0;width:1080px;height:1920px;mix-blend-mode:screen'; $('phu').append(gc)
el('div', 'full', $('phu')).style.background = 'linear-gradient(180deg,rgba(5,5,6,.86) 0,rgba(5,5,6,.6) 420px,transparent 720px,transparent 1560px,rgba(5,5,6,.85) 1850px)'
const kh2 = el('div', 'full', $('phu')); kh2.innerHTML = '<svg width="1080" height="1920" fill="none" stroke="url(#v)"><defs><linearGradient id="v" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fbe3a4"/><stop offset=".35" stop-color="#b98232"/><stop offset=".6" stop-color="#ffe9b0"/><stop offset="1" stop-color="#a8712a"/></linearGradient></defs><path pathLength="1" stroke-width="7" d="M540 56H1024V1800H56V56Z"/><path pathLength="1" stroke-width="2.5" d="M540 76H1004V1780H76V76Z"/></svg>'
const net = [...kh2.querySelectorAll('path')]; net.forEach((p) => { p.style.strokeDasharray = 1 })
document.body.style.setProperty('--chu', '#f1d596'); for (const e of document.querySelectorAll('.to')) e.style.cssText += 'background:linear-gradient(100deg,#c98f3c,#ffeab4 38%,#d9a24c 60%,#fff0c4 82%,#b87d30);-webkit-background-clip:text;color:transparent;padding:0 12px'
const kd = curve([[0, SPEC.xa || 1150], [2.2, SPEC.xa ? SPEC.xa * 1.25 : 1900], [4.6, 4700], [6, 4950]]), kp = curve([[0, 15], [2, 26], [4.7, 74], [6, 78]]), ka = curve([[0, -38], [2.4, -16], [4.8, 0], [6, 0]]), kz = curve([[0, SPEC.nhinCao || 120], [4.6, 40], [6, 40]]), kf = curve([[0, 260], [1.4, 1100], [4.2, 3400], [6, 4200]])
window.seek = (t) => {
  U.uF.value = kf(t); U.uT.value = t; U.uL.value = mix(-2600, 3000, ease((t - 3.1) / 2.7)); L2.position.set(mix(-1500, 1700, ease((t - 2.8) / 3)), 500, mix(-900, 900, ease((t - 2.8) / 3))); L2.intensity = 2600 * ease((t - 2.6) / .8)
  mayQuay(cam, [mix(80, 0, ease(t / 4)), 20, kz(t)], kd(t), kp(t), ka(t)); R.render(S, cam)
  gg.globalCompositeOperation = 'source-over'; gg.filter = 'brightness(1.5) contrast(2.2) blur(5px)'; gg.fillStyle = '#000'; gg.fillRect(0, 0, 270, 480); gg.drawImage($('gl'), 0, 0, 270, 480); gg.filter = 'none'; gc.style.opacity = .36
  net.forEach((p, i) => { p.style.strokeDashoffset = 1 - ease((t - 3.7 - i * .15) / 1.3) }); kh2.style.opacity = t > 3.7 ? 1 : 0; chu(t)
}
