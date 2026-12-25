import * as T from './vendor/three.module.js'
const SPEC = window.SPEC, K = SPEC.kieu, END = window.END = SPEC.end
document.body.classList.add('k' + K); const PHONG = K === 5 || K === 10 // phòng sáng, khối đất cắt rời
if (PHONG) document.body.classList.add('phong')
const $ = (id) => document.getElementById(id)
const el = (tag, cls, parent, html = '') => { const e = document.createElement(tag); if (cls) e.className = cls; e.innerHTML = html; parent.append(e); return e }
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x))
const back = (x) => { x = cl(x) - 1; return 1 + 2.5 * x * x * x + 1.5 * x * x }
const ease = (x) => { x = cl(x); return x * x * (3 - 2 * x) }
const out = (x) => 1 - (1 - cl(x)) ** 3
const mix = (a, b, k) => a + (b - a) * k
const seed = (s) => () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646
/** đường cong đơn điệu qua các mốc: không khựng, không vọt quá */
function curve(ks) {
  const n = ks.length, x = ks.map((k) => k[0]), y = ks.map((k) => k[1]), d = [], m = []
  if (n === 1) return () => y[0]
  for (let i = 0; i < n - 1; i++) d[i] = (y[i + 1] - y[i]) / (x[i + 1] - x[i])
  for (let i = 0; i < n; i++) {
    if (i === 0) m[i] = d[0] * .6; else if (i === n - 1) m[i] = d[n - 2] * .3
    else if (d[i - 1] * d[i] <= 0) m[i] = 0
    else { const h0 = x[i] - x[i - 1], h1 = x[i + 1] - x[i], a = 2 * h1 + h0, b = h1 + 2 * h0; m[i] = (a + b) / (a / d[i - 1] + b / d[i]) }
  }
  return (t) => {
    if (t <= x[0]) return y[0]; if (t >= x[n - 1]) return y[n - 1]
    let i = 0; while (t > x[i + 1]) i++
    const h = x[i + 1] - x[i], s = (t - x[i]) / h, s2 = s * s, s3 = s2 * s
    return (2 * s3 - 3 * s2 + 1) * y[i] + (s3 - 2 * s2 + s) * h * m[i] + (-2 * s3 + 3 * s2) * y[i + 1] + (s3 - s2) * h * m[i + 1]
  }
}
const loadImg = (src) => new Promise((r, j) => { const i = new Image(); i.onload = () => r(i); i.onerror = () => j(new Error('Không mở được ' + src)); i.src = src })
await new Promise((r, j) => { const s = document.createElement('script'); s.src = SPEC.map.data; s.onload = r; s.onerror = j; document.head.append(s) })
const C = window.CITY
if (SPEC.map.di) await new Promise((r, j) => { const s = document.createElement('script'); s.src = SPEC.map.di; s.onload = r; s.onerror = j; document.head.append(s) })
await Promise.all(['600 40px BVP', '800 40px BVP'].map((f) => document.fonts.load(f, 'Đà Nẵng ộ')))

// ---------- khung 3D ----------
const R = new T.WebGLRenderer({ canvas: $('gl'), antialias: true, preserveDrawingBuffer: true })
R.setSize(1080, 1920, false); R.shadowMap.enabled = true; R.shadowMap.type = T.PCFShadowMap; R.autoClear = true
const S = new T.Scene(), cam = new T.PerspectiveCamera(38, 1080 / 1920, 10, 1e7)
const V = (v) => ({ value: v })
async function tex(src, srgb = true) {
  const t = new T.Texture(await loadImg(src)); t.colorSpace = srgb ? T.SRGBColorSpace : T.NoColorSpace
  t.anisotropy = 8; t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter; t.needsUpdate = true; return t
}
const COM = `
float h1(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float gl(float x,float s,float w){float a=abs(fract(x/s-.5)-.5)*s,f=fwidth(x);return (1.-smoothstep(w,w+f*1.5,a))*min(1.,w*2.5/max(f,1e-4));}
`
const HAZE = `uniform vec3 uHz;uniform float uHa,uHd;vec3 haze(vec3 c,vec3 p){float d=distance(p,cameraPosition);return mix(c,uHz,uHa*(1.-exp(-max(d-uHd*.25,0.)/uHd)));}`
const U = { // dùng chung cho đất và nhà
  uHz: V(new T.Color('#b9cfdf')), uHa: V(0), uHd: V(26000), uSun: V(new T.Vector3(-.5, .62, .45).normalize()), uSc: V(new T.Color(1, .97, .9)), uAc: V(new T.Color(.5, .58, .68)),
  uN: V(0), uRad: V(-1), uSwp: V(0), uSwA: V(0), uNeon: V(K === 4 ? 1 : 0), uT: V(0), uG: V(-1), uGs: V(.0004), uGo: V(new T.Vector2()), uEx: V(PHONG ? 1.7 : 1.3), uGh: V(0),
  uMin: V(0), uS: V(new T.Vector3()), uLm: V(new T.Color(1, 1, 1)), uWet: V(0), uCov: V(0), uDi: V(0)
}

// ---------- đường xá vẽ thành ảnh: R đường lớn, G đường nhỏ, B quầng sáng ----------
const [bx0, bn0, bx1, bn1] = C.satBounds
const BIG = { motorway: 26, trunk: 24, primary: 22, secondary: 16 }
function roadTex() {
  const W = 4096, H = Math.round(W * (bn1 - bn0) / (bx1 - bx0)), k = W / (bx1 - bx0)
  const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c }
  const c = mk(W, H), g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'lighter'; g.lineJoin = g.lineCap = 'round'
  for (const [cls, , p] of C.r) {
    if (cls === 'footway' || cls === 'path' || cls === 'steps') continue
    g.beginPath(); p.forEach((q, i) => g[i ? 'lineTo' : 'moveTo']((q[0] - bx0) * k, (bn1 - q[1]) * k))
    g.strokeStyle = BIG[cls] ? '#f00' : '#0f0'; g.lineWidth = (BIG[cls] || 10) * k; g.stroke()
  }
  const s = mk(W / 4, H / 4), h = s.getContext('2d'); h.filter = 'blur(7px) brightness(2.2)'; h.drawImage(c, 0, 0, W / 4, H / 4)
  const s2 = mk(W / 4, H / 4), h2 = s2.getContext('2d'); h2.filter = 'grayscale(1)'; h2.drawImage(s, 0, 0); h2.filter = 'none'; h2.globalCompositeOperation = 'multiply'; h2.fillStyle = '#00f'; h2.fillRect(0, 0, W, H)
  g.drawImage(s2, 0, 0, W, H)
  const t = new T.CanvasTexture(c); t.colorSpace = T.NoColorSpace; t.anisotropy = 8; t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter; return t
}

/** Vẽ đường (nhựa, vỉa hè, vạch), cỏ, sông nét cao cho một ô đất, vì ảnh vệ tinh chỉ rõ tới 10 m. mat = true: ghi thành mặt nạ (đỏ là đường, lục là cây cỏ, lam là vỉa hè) */
const RW = { motorway: 18, trunk: 17, primary: 17, secondary: 14, tertiary: 11, residential: 7.5, unclassified: 7.5, living_street: 6 }
function sonTex([x0, n0, w], mat) {
  const W = 4096, k = W / w, c = document.createElement('canvas'); c.width = c.height = W; const g = c.getContext('2d'), X = (x) => (x - x0) * k, Y = (n) => W - (n - n0) * k
  const path = (p, z) => { g.beginPath(); p.forEach((q, i) => g[i ? 'lineTo' : 'moveTo'](X(q[0]), Y(q[1]))); if (z) g.closePath() }
  g.lineJoin = g.lineCap = 'round'; if (mat) { g.fillStyle = '#000'; g.fillRect(0, 0, W, W) }
  if (mat) { g.fillStyle = '#0f0'; for (const [cls, , p] of C.lu) if (/park|grass|garden|pitch|golf|recreation|cemetery/.test(cls)) { path(p, 1); g.fill() } }
  const rd = C.r.filter((q) => RW[q[0]] && q[2].length > 1).sort((a, b) => RW[a[0]] - RW[b[0]])
  for (const q of rd) { path(q[2]); g.lineWidth = (RW[q[0]] + 6) * k; g.strokeStyle = mat ? '#00f' : 'rgba(176,170,156,.9)'; g.stroke() }
  for (const q of rd) { path(q[2]); g.lineWidth = RW[q[0]] * k; g.strokeStyle = mat ? '#f00' : '#5b5e62'; g.stroke() }
  g.lineCap = 'butt'
  for (const q of rd) if (RW[q[0]] > 13) { path(q[2]); g.lineWidth = 1.1 * k; g.strokeStyle = mat ? '#ff9' : 'rgba(244,236,205,.85)'; g.setLineDash([9 * k, 9 * k]); g.stroke(); g.setLineDash([]) }
  const t = new T.CanvasTexture(c); t.colorSpace = mat ? T.NoColorSpace : T.SRGBColorSpace; t.anisotropy = 8; t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter; return t
}
/** nhiễu lặp liền mép, dùng cho mây và bóng mây */
function mayTex() {
  const W = 512, r = seed(21), out = new Float32Array(W * W); let tot = 0
  for (let o = 0; o < 6; o++) { const f = 4 << o, a = .56 ** o, l = Array.from({ length: f * f }, r); tot += a
    for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) { const u = x / W * f, v = y / W * f, i = u | 0, j = v | 0, p = ease(u - i), q = ease(v - j), at = (m, n) => l[(n % f) * f + m % f]; out[y * W + x] += a * mix(mix(at(i, j), at(i + 1, j), p), mix(at(i, j + 1), at(i + 1, j + 1), p), q) } }
  const d = new Uint8Array(W * W * 4); for (let i = 0; i < W * W; i++) { const v = cl(out[i] / tot) * 255; d.set([v, v, v, 255], i * 4) }
  const t = new T.DataTexture(d, W, W); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t
}

// ---------- mặt đất ----------
const [LON, LAT] = SPEC.tam, RE = 6371000, rad = Math.PI / 180, s0 = Math.sin(LAT * rad), c0 = Math.cos(LAT * rad)
/** kinh vĩ độ -> mét quanh tâm (x đông, y lên, z nam), tính bằng số thực 64 bit nên không rung */
function enu(lon, lat, h = 0) {
  const a = (lon - LON) * rad, b = lat * rad, r = RE + h, cb = Math.cos(b), sb = Math.sin(b), ca = Math.cos(a)
  return [r * cb * Math.sin(a), r * (s0 * sb + c0 * cb * ca) - RE, -r * (c0 * sb - s0 * cb * ca)]
}
const satT = K === 2 ? null : await tex(SPEC.map.sat), nuocT = await tex(SPEC.map.nuoc, false), roadT = K === 3 || K === 4 ? roadTex() : null
const years = []
if (K === 2) for (let y = SPEC.nam[0]; y <= SPEC.nam[1]; y++) years.push(await tex(SPEC.map.nam.replace(/%(25)?/, y)))
const blank = new T.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); blank.needsUpdate = true
const son = SPEC.son ? sonTex(SPEC.son, K === 8) : null, mayT = K === 9 ? mayTex() : null, gioT = K === 6 ? await tex(SPEC.map.gio, false) : null
const MAY = `uniform sampler2D tM;uniform float uCov;float may(vec2 p,float t){float a=texture2D(tM,p/10500.+vec2(t*.012,t*.004)).r,b=texture2D(tM,p/3100.+vec2(t*.02,-t*.006)).r;return a*.68+b*.32;}`
const GIO = `uniform sampler2D tI;uniform float uMin;vec3 mau(float m){return m<5.?vec3(.02,.62,.36):m<10.?vec3(.95,.62,.03):vec3(.93,.2,.1);}`
const DEF = { ...(K === 2 ? { YEARS: 1 } : {}), ...(roadT ? { ROADS: 1 } : {}), ...(son && K !== 8 ? { SON: 1 } : {}), ...(K === 8 ? { DUNG: 1 } : {}), ...(K === 9 ? { MAY: 1 } : {}), ...(K === 6 ? { GIO: 1 } : {}) }
const xU = { tS: V(son || blank), uBs: V(new T.Vector3(...(SPEC.son || [0, 0, 1]))), tM: V(mayT || blank), tI: V(gioT || blank) }
const GF = `#define GLINT ${son ? '.08' : '.5'}
` + COM + HAZE + MAY + GIO + `
uniform sampler2D tS;uniform vec3 uBs,uS,uLm;uniform float uWet,uDi;
uniform sampler2D tA,tB,t2,tW,tR;uniform vec4 b2,b3;uniform float uWipe,uN,uRad,uSwp,uSwA,uNeon,uT,uFar;uniform vec3 uSun;uniform vec2 uGo;
varying vec2 vL;varying vec3 vP;varying vec3 vNn;
void main(){
  vec2 u3=(vL-b3.xy)/(b3.zw-b3.xy),u2=(vL-b2.xy)/(b2.zw-b2.xy);
  vec2 e3=min(u3,1.-u3);float a3=smoothstep(0.,.06,min(e3.x,e3.y));
  vec2 e2=min(u2,1.-u2);float a2=smoothstep(0.,.12,min(e2.x,e2.y));
  vec3 c2=texture2D(t2,u2).rgb;vec3 cA=texture2D(tA,u3).rgb;
  float w=texture2D(tW,u3).r*a3;
  #ifdef YEARS
  vec3 cB=texture2D(tB,u3).rgb;float sx=gl_FragCoord.x/1080.;cA=mix(cA,cB,smoothstep(sx-.004,sx+.004,uWipe));
  #endif
  vec3 c=mix(c2,cA,a3);
  float nz=smoothstep(5200.,1800.,distance(vP,cameraPosition));c*=1.+nz*((vn(vP.xz*.11)-.5)*.34+(vn(vP.xz*.35+9.)-.5)*.26)*(1.-w);
  float wt=mix(step(c2.r*1.7,c2.b)*step(.09,c2.b),w,a3);
  vec3 Vd=normalize(vP-cameraPosition);float dist=distance(vP,cameraPosition);
  vec3 nn=normalize(vNn);float sh=clamp(dot(nn,uSun)/max(uSun.y,.2),.35,1.35);c*=mix(1.,sh,.65*(1.-wt));
  vec3 rn=normalize(vec3((vn(vP.xz*.03+uT*.3)-.5)*.12,1.,(vn(vP.zx*.027-uT*.25)-.5)*.12));
  float fr=pow(1.-max(dot(-Vd,rn),0.),4.);
  float sp=pow(max(dot(reflect(Vd,rn),uSun),0.),60.);
  c=mix(c,uHz,wt*fr*.55*step(dist,2e5));c+=wt*sp*vec3(1.,.85,.6)*GLINT*step(dist,2e5)*(1.-uN);
  #ifdef ROADS
  vec3 r=texture2D(tR,u3).rgb*a3;float lum=dot(c,vec3(.3,.6,.1));
  if(uN>0.){
    float urb=smoothstep(.1,.32,lum)*(1.-wt);vec2 q=vP.xz/26.;float fw=clamp(fwidth(q.x)+fwidth(q.y),0.,3.);
    float sp1=step(.8,h1(floor(q)))*smoothstep(.45,.1,length(fract(q)-.5));
    vec3 n=c*vec3(.05,.085,.17)+vec3(.002,.004,.012);
    vec3 warm=vec3(1.,.55,.2);
    n+=urb*mix(sp1*1.3,.05,smoothstep(.5,2.,fw))*mix(warm,vec3(1.,.82,.6),step(.8,h1(floor(q)+9.)))*.55;
    if(wt>.5)n=c*vec3(.03,.05,.085)+vec3(.001,.003,.009);
    n+=warm*(r.r*.58+r.g*.22+r.b*.30)*(1.-wt*.7);
    if(wt>.01){vec2 dv=normalize(Vd.xz)*vec2(1.,-1.);float rf=0.;float ji=h1(gl_FragCoord.xy);for(int i=1;i<13;i++){float k=float(i)-ji;vec2 uu=u3+dv*(k*17.)/12300.;vec3 q3=texture2D(tR,uu).rgb;rf+=(q3.r*.7+q3.b*.55)*(1.-texture2D(tW,uu).r*.8)*exp(-k*.24);}
      n+=wt*a3*warm*rf*.3*(.25+1.3*vn(vec2(dot(vP.xz,vec2(dv.y,dv.x))*.07,dot(vP.xz,vec2(dv.x,-dv.y))*.006+uT*.5)));}
    vec3 du=c*mix(vec3(1.),vec3(1.02,.72,.6),smoothstep(0.,.45,uN));
    c=mix(du,n,smoothstep(.25,.95,uN));
  }
  if(uNeon>0.){
    float d=length(vP.xz-uGo),rv=smoothstep(uRad+30.,uRad-60.,d);
    vec3 bs=mix(vec3(.018,.035,.05),c*vec3(.16,.2,.24),step(9e3,uFar))*(.6+.8*lum);
    vec3 nw=mix(vec3(.008,.04,.058)+lum*vec3(.03,.10,.13),vec3(.0,.028,.055),wt);
    nw+=vec3(.05,.55,.7)*(gl(vP.x,500.,2.5)+gl(vP.z,500.,2.5))*.22;
    nw+=vec3(.12,.85,1.)*r.r*.95+vec3(.05,.42,.62)*r.g*.6+vec3(.02,.24,.34)*r.b;
    float ed=wt*(1.-smoothstep(.0,.9,abs(w-.55)*2.));nw+=vec3(.1,.7,.8)*ed*.6;
    c=mix(c*vec3(.2,.27,.34),nw,rv);
    c+=vec3(.35,.95,1.)*exp(-abs(d-uRad)/45.)*1.1*step(0.,uRad)*(1.-smoothstep(5200.,6500.,uRad));
    c+=vec3(.1,.6,.75)*exp(-max(uRad-d,0.)/500.)*step(d,uRad)*.3*(1.-smoothstep(5200.,6500.,uRad));
    float ring=0.;for(int i=1;i<5;i++)ring+=exp(-abs(d-float(i)*1000.)/max(7.,fwidth(d)));c+=vec3(.2,.85,1.)*ring*.28*rv;
    float an=atan(vP.z-uGo.y,vP.x-uGo.x),da=mod(an-uSwp,6.2832);c+=vec3(.1,.75,.85)*exp(-da*2.6)*.42*uSwA*smoothstep(4300.,3900.,d);
  }
  #endif
  #ifdef SON
  {vec2 us=(vec2(vP.x,-vP.z)-uBs.xy)/uBs.z,es=min(us,1.-us);vec4 so=texture2D(tS,us);c=mix(c,so.rgb*(.9+.2*vn(vP.xz*.2)),so.a*.92*smoothstep(0.,.06,min(es.x,es.y)));}
  #endif
  #ifdef GIO
  {float ti=texture2D(tI,u3).r,m=ti*25.1,fw=max(fwidth(m),.02),ld=(1.-smoothstep(.35,.75,w))*smoothstep(.985,.93,ti)*a3;
   float lu=dot(c,vec3(.3,.6,.1));vec3 dk=mix(vec3(lu),c,.45)*vec3(.40,.46,.54);
   float inn=smoothstep(uMin+.12,uMin-.12,m)*ld*smoothstep(15.1,14.9,m);vec3 cc=mau(m);
   c=mix(dk,cc*(.30+1.15*lu)+cc*.10+lu*.12,inn*.74);
   float ln=0.;for(int i=1;i<4;i++){float q=float(i)*5.;ln+=smoothstep(fw*2.6+.05,fw*.8,abs(m-q))*step(q,uMin+.1);}
   c=mix(c,vec3(1.),min(ln,1.)*ld*.92);
   c+=(cc*.6+.5)*exp(-abs(m-uMin)/.22)*ld*step(uMin,14.95)*step(.05,uMin);}
  #endif
  #ifdef DUNG
  {vec2 us=(vec2(vP.x,-vP.z)-uBs.xy)/uBs.z,es=min(us,1.-us);vec3 mk=texture2D(tS,us).rgb*smoothstep(0.,.05,min(es.x,es.y));
   float d=distance(vP.xz,uGo)/1000.*.42+.12*vn(vP.xz*.006);vec3 s=smoothstep(vec3(0.),vec3(.28),uS-d);
   float a=vn(vP.xz*.006),b=vn(vP.xz*.05),e=vn(vP.xz*.35);
   vec3 so=mix(vec3(.27,.155,.075),vec3(.46,.29,.155),a)*(.74+.34*b+.18*e);so=mix(so,vec3(.23,.31,.10)*(.8+.4*b),s.z*.62);
   so=mix(so,vec3(.11,.30,.06)*(.8+.4*e),mk.g*s.z*(1.-mk.r));
   vec3 bed=vec3(.17,.105,.06)*(.8+.4*b);vec3 wa=mix(vec3(.008,.14,.27),vec3(.02,.26,.38),a)+vec3(1.)*pow(max(dot(reflect(Vd,rn),uSun),0.),40.)*.35;wa=mix(wa,uHz,fr*.3);
   float sho=w*(1.-w)*4.;so=mix(so,vec3(.86,.76,.55),smoothstep(.2,.8,sho)*.7);
   vec3 g2=mix(so,mix(bed,wa,s.x),smoothstep(.35,.65,w));
   float rm=max(mk.r,0.);vec3 rc=mix(vec3(.52,.48,.42),vec3(.075,.08,.09),smoothstep(.4,.6,rm));rc=mix(rc,vec3(.9,.86,.7),smoothstep(.5,.9,mk.b*mk.r));
   float ra=max(smoothstep(.3,.6,mk.b),smoothstep(.3,.6,rm));float ed=exp(-abs(uS.y-d-.1)/.05)*step(.01,uS.y);
   c=mix(g2,rc,ra*s.y)+vec3(1.,.62,.2)*ra*ed*.9;}
  #endif
  #ifdef MAY
  {float sh=smoothstep(1.-uCov-.02,1.-uCov+.13,may(vP.xz+vec2(700.,-500.),uT));c*=mix(1.,.5,sh);}
  c*=mix(1.,.72,uWet*(1.-wt));c=mix(c,uHz*.75,uWet*(1.-wt)*smoothstep(.45,.62,vn(vP.xz*.03))*(1.-smoothstep(4.,25.,vP.y))*pow(1.-max(dot(-Vd,vec3(0,1,0)),0.),2.)*.9);
  #endif
  c*=uLm;c=haze(c,vP);
  gl_FragColor=vec4(c,mix(a2,1.,a3));
  #include <colorspace_fragment>
}`
const dl = (b) => new T.Vector4(b[0] - LON, b[1] - LAT, b[2] - LON, b[3] - LAT)
const gU = { ...U, ...xU, tA: V(satT || years[0]), tB: V(years[1] || blank), t2: V(blank), tW: V(nuocT), tR: V(roadT || blank), b2: V(dl(SPEC.tinh)), b3: V(dl(SPEC.anh)), uWipe: V(0), uFar: V(0) }
const groundMat = (extra = {}) => new T.ShaderMaterial({
  uniforms: gU, transparent: true, defines: DEF,
  vertexShader: 'attribute vec2 ll;varying vec2 vL;varying vec3 vP;varying vec3 vNn;void main(){vL=ll;vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;vNn=normal;gl_Position=projectionMatrix*viewMatrix*w;}',
  fragmentShader: GF, ...extra
})
const world = new T.Group(); S.add(world) // quả đất: quay quanh tâm khi ở xa
if (!PHONG) {
  const im = await loadImg(SPEC.map.cao), c = document.createElement('canvas'); c.width = im.width; c.height = im.height
  const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0); const px = g.getImageData(0, 0, c.width, c.height).data, [w, s, e, n] = SPEC.tinh
  const hAt = (lon, lat) => { // nội suy hai chiều
    const x = cl((lon - w) / (e - w), 0, .9999) * (c.width - 1), y = cl((n - lat) / (n - s), 0, .9999) * (c.height - 1), i = x | 0, j = y | 0, f = x - i, q = y - j
    const at = (a, b) => { const o = (b * c.width + a) * 4; return (px[o] * 256 + px[o + 1]) / 16 }
    return (at(i, j) * (1 - f) + at(i + 1, j) * f) * (1 - q) + (at(i, j + 1) * (1 - f) + at(i + 1, j + 1) * f) * q
  }
  gU.t2.value = await tex(SPEC.map.tinh)
  const N = 440, pos = [], ll = [], idx = [], f = (u, a, b) => { const v = Math.sign(u) * (.1 * Math.abs(u) + .9 * Math.abs(u) ** 3); return v < 0 ? -v * a : v * b }
  for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) {
    const a = f(i / N * 2 - 1, w - LON, e - LON), b = f(j / N * 2 - 1, s - LAT, n - LAT); pos.push(...enu(LON + a, LAT + b, hAt(LON + a, LAT + b))); ll.push(a, b)
    if (i < N && j < N) { const k = j * (N + 1) + i; idx.push(k, k + 1, k + N + 1, k + 1, k + N + 2, k + N + 1) }
  }
  const G = new T.BufferGeometry(); G.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); G.setAttribute('ll', new T.Float32BufferAttribute(ll, 2)); G.setIndex(idx); G.computeVertexNormals()
  const m = new T.Mesh(G, groundMat()); m.renderOrder = 5; m.frustumCulled = false; world.add(m)
}

// ---------- nhà ----------
const satPx = await (async () => { const i = await loadImg(SPEC.map.sat), c = document.createElement('canvas'); c.width = c.height = 1024; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(i, 0, 0, 1024, 1024); return g.getImageData(0, 0, 1024, 1024).data })()
const GROW = `attribute vec4 aC;uniform float uG,uGs,uEx,uGh;uniform vec2 uGo;
float grow(){float x=clamp((uG-distance(aC.xy,uGo)*uGs-aC.w*.3-smoothstep(22.,60.,aC.z)*uGh)/.6,0.,1.)-1.;return max(0.,1.+2.5*x*x*x+1.5*x*x);}`
let bMesh = null, bLine = null, bCount = 0
function buildings(keep, own = {}) {
  const UU = { ...U, ...own }
  const pos = [], nor = [], aC = [], col = [], uv = [], ln = [], lc = [], lk = [], r = seed(11), lin = new T.Color()
  for (const [h, , ring0] of C.b) {
    let ring = ring0.slice(); const l = ring.length - 1; if (ring[0][0] === ring[l][0] && ring[0][1] === ring[l][1]) ring.pop()
    let area = 0; ring.forEach((p, i) => { const q = ring[(i + 1) % ring.length]; area += p[0] * q[1] - q[0] * p[1] }); if (Math.abs(area) < 50) continue; if (area < 0) ring.reverse()
    let cx = 0, cn = 0; for (const p of ring) { cx += p[0]; cn += p[1] } cx /= ring.length; cn /= ring.length
    if (keep && !keep(cx, cn, ring)) continue
    bCount++
    const sd = r(), i = ((cl((bn1 - cn) / (bn1 - bn0)) * 1023 | 0) * 1024 + (cl((cx - bx0) / (bx1 - bx0)) * 1023 | 0)) * 4
    lin.setRGB(satPx[i] / 255, satPx[i + 1] / 255, satPx[i + 2] / 255, T.SRGBColorSpace)
    const v = .55 + .4 * r(), m = PHONG ? .72 : .45, rc = [mix(lin.r, v, m), mix(lin.g, v * .97, m), mix(lin.b, v * .91, m)], wc = [mix(rc[0], .72, .45), mix(rc[1], .7, .45), mix(rc[2], .66, .45)]
    const push = (x, y, n, nx, ny, nz, c, a) => { pos.push(x, y, -n); nor.push(nx, ny, nz); aC.push(cx, -cn, h, sd); col.push(...c); uv.push(a, y) }
    let acc = 0
    ring.forEach((p, k) => {
      const q = ring[(k + 1) % ring.length], dx = q[0] - p[0], dn = q[1] - p[1], L = Math.hypot(dx, dn) || 1, nx = dn / L, nz = dx / L, a = acc, b = acc + L; acc = b
      push(p[0], 0, p[1], nx, 0, nz, wc, a); push(q[0], 0, q[1], nx, 0, nz, wc, b); push(q[0], h, q[1], nx, 0, nz, wc, b)
      push(p[0], 0, p[1], nx, 0, nz, wc, a); push(q[0], h, q[1], nx, 0, nz, wc, b); push(p[0], h, p[1], nx, 0, nz, wc, a)
      if (K === 4) { const e = (x, y, n) => { ln.push(x, y, -n); lc.push(cx, -cn, h, sd) }; e(p[0], h, p[1]); e(q[0], h, q[1]); if (h > 14) { e(p[0], 0, p[1]); e(p[0], h, p[1]) } if (h > 45) for (let y = 14; y < h - 6; y += 14) { e(p[0], y, p[1]); e(q[0], y, q[1]) } }
    })
    for (const t of T.ShapeUtils.triangulateShape(ring.map((p) => new T.Vector2(p[0], p[1])), [])) for (const k of t) push(ring[k][0], h, ring[k][1], 0, 1, 0, rc, 0)
  }
  const G = new T.BufferGeometry(), F = (a, n) => new T.Float32BufferAttribute(a, n)
  G.setAttribute('position', F(pos, 3)); G.setAttribute('normal', F(nor, 3)); G.setAttribute('aC', F(aC, 4)); G.setAttribute('color', F(col, 3)); G.setAttribute('uv', F(uv, 2))
  const M = new T.ShaderMaterial({
    defines: DEF, uniforms: { ...UU, ...xU, tRoof: V(satT), uBm: V(new T.Vector4(bx0, bn0, bx1, bn1)) }, side: T.DoubleSide, transparent: true,
    vertexShader: GROW + `attribute vec3 color;varying vec3 vC,vN,vP;varying vec2 vU;varying vec4 vA;varying vec2 vA2;void main(){vec3 p=position;vA2=vec2(position.x,-position.z);float g=grow();p.y=p.y*g*uEx-(g<.01?8.:0.);vC=color;vN=mat3(modelMatrix)*normal;vU=vec2(uv.x,position.y);vA=vec4(aC.zw,g,normal.y);vec4 w=modelMatrix*vec4(p,1.);vP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
    fragmentShader: COM + HAZE + MAY + GIO + `uniform vec3 uLm;uniform float uWet;uniform sampler2D tRoof;uniform vec4 uBm;uniform vec3 uSun,uSc,uAc;uniform float uN,uNeon,uRad,uT,uG;uniform vec2 uGo;varying vec3 vC,vN,vP;varying vec2 vU,vA2;varying vec4 vA;
void main(){
  if(vA.z<.01)discard;vec3 n=normalize(vN);float roof=step(.5,vA.w),d=max(dot(n,uSun),0.),h=vA.x;
  float ao=mix(mix(.55,1.,smoothstep(0.,min(h,24.),vU.y)),1.,roof);
  vec2 q=vU/vec2(3.4,3.5),fw=fwidth(q),id=floor(q),f=fract(q);float vis=1.-smoothstep(.35,.9,max(fw.x,fw.y)),win=step(.18,f.x)*step(f.x,.84)*step(.22,f.y)*step(f.y,.8)*(1.-roof);
  float bg=step(28.,h);vec3 base=vC;if(roof>.5){vec3 rt=texture2D(tRoof,(vA2-uBm.xy)/(uBm.zw-uBm.xy)).rgb;base=mix(base*.85,rt*1.3,.72);}
  #ifdef DUNG
  {vec3 tint=mix(vec3(.86,.80,.70),mix(vec3(.78,.42,.30),vec3(.62,.70,.76),step(.5,fract(vA.y*5.7))),step(.72,fract(vA.y*9.3))*roof);base=mix(tint*(.78+.3*fract(vA.y*3.1)),vec3(.80,.86,.90),bg);}
  #endif
  #ifdef GIO
  {float ti=texture2D(tI,(vA2-uBm.xy)/(uBm.zw-uBm.xy)).r,m=ti*25.1;float lu=dot(base,vec3(.3,.6,.1));base=mix(base*vec3(.40,.46,.54),mau(m)*(.35+.95*lu)+.05,smoothstep(uMin+.12,uMin-.12,m)*.68*step(m,15.)*step(ti,.985));}
  #endif
  base=mix(base,base*mix(vec3(.55,.62,.7),vec3(.34,.46,.56),bg),mix(.45,win,vis)*(1.-roof));
  vec3 c=base*(uSc*d*1.05+uAc*(.55+.45*n.y)*.95)*ao;
  if(uN>0.){
    vec2 q2=vU/vec2(9.,7.),id2=floor(q2);float v2=1.-smoothstep(.4,1.1,max(fwidth(q2.x),fwidth(q2.y)));
    float th=mix(.3,.52,bg),a=step(h1(id+vA.y*91.),th)*win,b=step(h1(id2+vA.y*57.),th)*.42;float l=mix(mix(.17,b,v2),a,vis)*(1.-roof);
    float on=smoothstep(0.,.08,uN-.3-fract(vA.y*13.7)*.4);
    vec3 lc=mix(vec3(1.,.55,.22),vec3(1.,.78,.5),fract(vA.y*7.3));vec3 ng=base*vec3(.035,.055,.12)*(1.+.5*roof)+l*lc*1.25*on;
    ng+=vec3(1.,.5,.18)*exp(-vP.y/11.)*.16*(1.-roof)*on;
    ng+=on*bg*step(60.,h)*lc*smoothstep(h-5.,h-1.,vU.y)*(1.-roof)*1.6;
    c=mix(c*mix(vec3(1.),vec3(1.02,.84,.78),smoothstep(0.,.4,uN)),ng,smoothstep(.25,.95,uN));
  }
  if(uNeon>0.){float k=clamp(vU.y/90.,0.,1.);c=mix(vec3(.01,.06,.085),vec3(.05,.42,.55),k)*(.55+.45*d)+roof*mix(vec3(.004,.05,.07),vec3(.5,.36,.08),smoothstep(35.,120.,h));}
  #ifdef MAY
  c*=mix(1.,.62,smoothstep(1.-uCov-.02,1.-uCov+.13,may(vP.xz+vec2(700.,-500.),uT)))*mix(1.,.78,uWet);
  #endif
  c*=uLm;gl_FragColor=vec4(haze(c,vP),1.);
  #include <colorspace_fragment>
}` })
  bMesh = new T.Mesh(G, M); bMesh.frustumCulled = false; bMesh.castShadow = true; bMesh.renderOrder = 10
  const dm = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, side: T.DoubleSide })
  dm.onBeforeCompile = (s) => { for (const k of ['uG', 'uGs', 'uGo', 'uEx', 'uGh']) s.uniforms[k] = UU[k]; s.vertexShader = GROW + '\n' + s.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed=position;transformed.y*=grow()*uEx;') }
  bMesh.customDepthMaterial = dm
  if (K === 4) {
    const L = new T.BufferGeometry(); L.setAttribute('position', F(ln, 3)); L.setAttribute('aC', F(lc, 4))
    bLine = new T.LineSegments(L, new T.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, blending: T.AdditiveBlending, vertexShader: GROW + 'varying float vH,vG,vD;void main(){vec3 p=position;vG=grow();p.y=p.y*vG*uEx+.6;vH=aC.z;vec4 w=modelMatrix*vec4(p,1.);vD=distance(w.xyz,cameraPosition);gl_Position=projectionMatrix*viewMatrix*w;}', fragmentShader: 'varying float vH,vG,vD;void main(){if(vG<.01)discard;vec3 c=mix(vec3(.1,.62,.78),vec3(1.,.78,.3),smoothstep(35.,110.,vH));gl_FragColor=vec4(c*mix(.55,1.1,smoothstep(12.,60.,vH)),1.);}' }))
    bLine.frustumCulled = false; bLine.renderOrder = 11; S.add(bLine)
  }
  return bMesh
}
const sun = new T.DirectionalLight(0xffffff, 1); sun.castShadow = K !== 2 && K !== 4; sun.shadow.mapSize.set(4096, 4096); sun.shadow.bias = -.0006; S.add(sun, sun.target)
function shadowBox(at, r) { sun.target.position.set(at[0], 0, -at[1]); sun.position.copy(sun.target.position).addScaledVector(U.uSun.value, 9000); const c = sun.shadow.camera; c.left = c.bottom = -r; c.right = c.top = r; c.near = 100; c.far = 18000; c.updateProjectionMatrix() }
const shMat = new T.ShadowMaterial({ opacity: .42, color: 0x0a1420, depthWrite: false })
let shadowPlane = null
if (K !== 2 && !PHONG) {
  S.add(buildings())
  if (sun.castShadow) { shadowPlane = new T.Mesh(new T.PlaneGeometry(9200, 9200).rotateX(-Math.PI / 2), shMat); shadowPlane.position.set(0, 1.5, 300); shadowPlane.receiveShadow = true; shadowPlane.renderOrder = 6; S.add(shadowPlane) }
}

// ---------- kiểu 1: quả đất ----------
let globe = null
if (K === 1) {
  const gC = V(new T.Vector3(0, -RE, 0)), gL = V(1), gK = V(1)
  const load = async (src, box, seg, order, feather) => {
    const [w, s, e, n] = box, g = new T.BufferGeometry(), pos = [], uv = [], idx = [], N = seg[0], M = seg[1]
    for (let j = 0; j <= M; j++) for (let i = 0; i <= N; i++) { pos.push(...enu(w + (e - w) * i / N, s + (n - s) * j / M)); uv.push(i / N, j / M); if (i < N && j < M) { const k = j * (N + 1) + i; idx.push(k, k + 1, k + N + 1, k + 1, k + N + 2, k + N + 1) } }
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx)
    const m = new T.Mesh(g, new T.ShaderMaterial({
      uniforms: { ...U, tA: V(await tex(src)), uC: gC, uLit: gL, uA: V(1), uOff: V(0), uKh: gK }, transparent: true, depthTest: false, depthWrite: false,
      vertexShader: 'varying vec2 vU;varying vec3 vP;void main(){vU=uv;vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
      fragmentShader: HAZE + `uniform sampler2D tA;uniform vec3 uC;uniform float uLit,uA,uOff,uKh;varying vec2 vU;varying vec3 vP;void main(){
vec4 t=texture2D(tA,vU+vec2(uOff,0.));vec3 c=t.rgb;float a=1.;vec3 n=normalize(vP-uC),v=normalize(cameraPosition-vP);
${feather === 'may' ? 'a=t.a*uA*smoothstep(.0,.25,dot(n,v));c=vec3(.95,.97,1.);' : feather ? `vec2 e=min(vU,1.-vU);a=smoothstep(0.,${feather},min(e.x,e.y));float sb=step(c.r*1.6,c.b);c*=mix(vec3(1.),mix(vec3(.42,.42,.3),vec3(1.05,.95,1.25),sb),uKh);` : ''}
float l=smoothstep(-.12,.55,dot(n,normalize(vec3(-.55,.62,.5))));c*=mix(1.,.05+1.1*l,uLit);
${feather === 'may' ? '' : 'float f=pow(1.-max(dot(n,v),0.),2.6);c=mix(c,vec3(.25,.55,1.)*(.12+l),f*.75*uLit);'}
gl_FragColor=vec4(haze(c,vP),a);
#include <colorspace_fragment>
}` }))
    m.renderOrder = order; m.frustumCulled = false; world.add(m); return m
  }
  globe = { gL, gK }
  await load(SPEC.map.dat, [-180, -89.9, 180, 89.9], [256, 128], 1, 0)
  await load(SPEC.map.vung, SPEC.vung, [48, 48], 2, .2)
  globe.may = await load(SPEC.map.may, [-180, -89.9, 180, 89.9], [256, 128], 6, 'may'); globe.may.scale.setScalar(1.004); globe.may.position.y = RE * .004
  // quầng khí quyển
  const at = new T.Mesh(new T.SphereGeometry(RE * 1.028, 128, 96), new T.ShaderMaterial({ side: T.BackSide, transparent: true, depthTest: false, depthWrite: false, blending: T.AdditiveBlending, uniforms: { uC: gC, uLit: gL },
    vertexShader: 'varying vec3 vP;void main(){vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader: `uniform vec3 uC;uniform float uLit;varying vec3 vP;void main(){vec3 d=normalize(vP-cameraPosition),o=uC-cameraPosition;float b=length(cross(d,o))/${RE}.;vec3 p=normalize(cameraPosition+d*dot(d,o)-uC);float l=smoothstep(-.3,.6,dot(p,normalize(vec3(-.55,.62,.5))));float x=clamp((b-1.)/.028,0.,1.);gl_FragColor=vec4(vec3(.3,.62,1.)*pow(1.-x,3.)*l*1.1*uLit,1.);}` }))
  at.position.y = -RE; at.renderOrder = 0; at.frustumCulled = false; S.add(at)
  const r = seed(5), sp = [], sc = []
  for (let i = 0; i < 2600; i++) { const u = r() * 2 - 1, a = r() * 6.283, q = Math.sqrt(1 - u * u), b = .25 + .75 * r() ** 4; sp.push(q * Math.cos(a) * 8e7, u * 8e7, q * Math.sin(a) * 8e7); sc.push(b, b * .97, b * .92) }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(sp, 3)); g.setAttribute('color', new T.Float32BufferAttribute(sc, 3))
  globe.sao = new T.Points(g, new T.PointsMaterial({ size: 2.6, sizeAttenuation: false, vertexColors: true, depthTest: false, transparent: true })); globe.sao.renderOrder = -1; globe.sao.frustumCulled = false; S.add(globe.sao)
}

// ---------- bầu trời cho kiểu 2, 3, 4 và đoạn cuối kiểu 1 ----------
const skyU = { a: V(new T.Color('#4f86b8')), b: V(new T.Color('#b9cfdf')), o: V(1) }
if (!PHONG) {
  const m = new T.Mesh(new T.SphereGeometry(1, 48, 32), new T.ShaderMaterial({ side: T.BackSide, transparent: true, depthTest: false, depthWrite: false, uniforms: skyU, vertexShader: 'varying float y;void main(){y=position.y;vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position*1e6,1.);gl_Position=vec4(p.xy,p.w*.9999,p.w);}', fragmentShader: 'uniform vec3 a,b;uniform float o;varying float y;void main(){gl_FragColor=vec4(mix(b,a,smoothstep(-.02,.32,y)),o);\n#include <colorspace_fragment>\n}' }))
  m.renderOrder = -2; m.frustumCulled = false; S.add(m); globe && (globe.sky = m)
}

// ---------- kiểu 3: xe chạy ----------
let cars = null
if (K === 3) {
  const roads = C.r.filter((r) => BIG[r[0]] && r[2].length > 1).map((r) => { let L = 0; const a = [0]; for (let i = 1; i < r[2].length; i++) a.push(L += Math.hypot(r[2][i][0] - r[2][i - 1][0], r[2][i][1] - r[2][i - 1][1])); return { p: r[2], a, L } }).filter((r) => r.L > 60)
  const tot = roads.reduce((s, r) => s + r.L, 0), r = seed(3), N = 3600, list = []
  for (const q of roads) for (let i = 0, n = Math.round(q.L / tot * N + r() * .8); i < n; i++) list.push({ q, s: r() * q.L, d: r() < .5 ? 1 : -1, v: 26 + 22 * r() })
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(new Float32Array(list.length * 3), 3)); g.setAttribute('color', new T.Float32BufferAttribute(list.flatMap((c) => c.d > 0 ? [1, .9, .7] : [1, .16, .08]), 3))
  const m = new T.Points(g, new T.PointsMaterial({ size: 4.2, sizeAttenuation: false, vertexColors: true, transparent: true, blending: T.AdditiveBlending, depthWrite: false })); m.frustumCulled = false; m.renderOrder = 12; S.add(m)
  cars = (t, a) => {
    m.visible = a > .01; m.material.opacity = a; if (!m.visible) return; const P = g.attributes.position
    list.forEach((c, i) => { let s = (c.s + c.d * c.v * t) % c.q.L; if (s < 0) s += c.q.L; let k = 1; while (c.q.a[k] < s) k++; const f = (s - c.q.a[k - 1]) / (c.q.a[k] - c.q.a[k - 1] || 1), p = c.q.p[k - 1], q = c.q.p[k], dx = q[0] - p[0], dn = q[1] - p[1], l = Math.hypot(dx, dn) || 1, o = 5 * c.d; P.setXYZ(i, p[0] + dx * f + dn / l * o, 4, -(p[1] + dn * f - dx / l * o)) }); P.needsUpdate = true
  }
}

// ---------- kiểu 5: khối đất ----------
let slab = null
const slabs = PHONG ? (Array.isArray(SPEC.khoi) ? SPEC.khoi : [SPEC.khoi]).map(khoiDat) : []; slab = slabs[0] || null
if (PHONG) {
  const bg = document.createElement('canvas'); bg.width = 270; bg.height = 480; const b = bg.getContext('2d'), gr = b.createRadialGradient(135, 270, 10, 135, 270, 330); gr.addColorStop(0, '#ffffff'); gr.addColorStop(.5, '#eef3f5'); gr.addColorStop(1, '#ccd9df'); b.fillStyle = gr; b.fillRect(0, 0, 270, 480)
  const bt = new T.CanvasTexture(bg); bt.colorSpace = T.SRGBColorSpace; S.background = bt
}
function khoiDat(khoi) {
  const { at, w } = khoi, H = w / 2, D = w * .115, slab = new T.Group(); slab.khoi = khoi; S.add(slab); const inner = new T.Group(); slab.add(inner); inner.position.set(-at[0], 0, at[1])
  const kx = (SPEC.anh[2] - SPEC.anh[0]) / (bx1 - bx0), ky = (SPEC.anh[3] - SPEC.anh[1]) / (bn1 - bn0)
  const top = new T.PlaneGeometry(w, w, 2, 2).rotateX(-Math.PI / 2); top.translate(at[0], 0, -at[1]); const p = top.attributes.position, ll = []
  for (let i = 0; i < p.count; i++) ll.push(SPEC.anh[0] + (p.getX(i) - bx0) * kx - LON, SPEC.anh[1] + (-p.getZ(i) - bn0) * ky - LAT)
  top.setAttribute('ll', new T.Float32BufferAttribute(ll, 2)); const tm = new T.Mesh(top, groundMat({ transparent: false })); inner.add(tm)
  const sp = new T.Mesh(new T.PlaneGeometry(w, w).rotateX(-Math.PI / 2), new T.ShadowMaterial({ opacity: .38, color: 0x0b1a28, depthWrite: false })); sp.position.set(at[0], 1.5, -at[1]); sp.receiveShadow = true; sp.renderOrder = 6; inner.add(sp)
  const side = new T.ShaderMaterial({ uniforms: { ...U, tW: V(nuocT), uB: V(new T.Vector4(bx0, bn0, bx1, bn1)), uD: V(D) }, vertexShader: 'varying vec3 vO,vN;void main(){vO=position;vN=mat3(modelMatrix)*normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: COM + `uniform sampler2D tW;uniform vec4 uB;uniform float uD;uniform vec3 uSun;varying vec3 vO,vN;void main(){
float s=vO.x+vO.z,y=-vO.y/uD;float w=texture2D(tW,(vec2(vO.x,-vO.z)-uB.xy)/(uB.zw-uB.xy)).r;
float n=vn(vec2(s*.004,y*2.))*.08+vn(vec2(s*.02,3.))*.02,k=y+n;
vec3 c=mix(vec3(.30,.17,.09),vec3(.42,.26,.14),smoothstep(.1,.4,k));c=mix(c,vec3(.52,.38,.24),smoothstep(.40,.43,k));c=mix(c,vec3(.36,.28,.22),smoothstep(.66,.69,k));c=mix(c,vec3(.25,.22,.21),smoothstep(.86,.89,k));
c*=.86+.28*vn(vec2(s*.05,y*40.));c=mix(vec3(.2,.32,.1),c,smoothstep(.035,.06,y+n*.3));
float st=step(.86,h1(floor(vec2(s/38.,y*14.))))*step(.12,y);c=mix(c,c*1.35,st*smoothstep(.5,.2,length(fract(vec2(s/38.,y*14.))-.5)));
float bed=.34+.10*vn(vec2(s*.0016,7.));vec3 wa=mix(vec3(.16,.58,.70),vec3(.02,.17,.34),smoothstep(0.,bed,y));wa+=vec3(.1,.16,.16)*pow(vn(vec2(s*.012+uSun.x,y*6.)),3.);wa=mix(wa,vec3(.75,.93,.96),smoothstep(.022,.008,y));
wa=mix(wa,vec3(.62,.5,.33),smoothstep(bed-.012,bed+.012,y)*(1.-smoothstep(bed+.05,bed+.12,y)));
float iw=smoothstep(.35,.65,w)*(1.-smoothstep(bed+.05,bed+.12,y));c=mix(c,wa,iw);
c*=.62+.5*max(dot(normalize(vN),uSun),0.);gl_FragColor=vec4(c,1.);
#include <colorspace_fragment>
}` })
  const box = new T.BoxGeometry(w, D, w, 1, 1, 1); box.translate(at[0], -D / 2, -at[1]); const no = new T.MeshBasicMaterial({ visible: false }); inner.add(new T.Mesh(box, [side, side, no, side, side, side]))
  inner.add(buildings((x, n, ring) => ring.every((q) => Math.abs(q[0] - at[0]) < H - 12 && Math.abs(q[1] - at[1]) < H - 12), { uGo: V(new T.Vector2(at[0], -at[1])) })); slab.D = D; slab.w = w
  const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'); g.filter = 'blur(34px)'; g.fillStyle = 'rgba(24,50,66,.55)'; g.fillRect(110, 110, 292, 292)
  slab.bong = new T.Mesh(new T.PlaneGeometry(w * 1.76, w * 1.76).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ map: new T.CanvasTexture(c), transparent: true, depthWrite: false })); slab.bong.renderOrder = -1; S.add(slab.bong)
  return slab
}

// ---------- kiểu 7: tuyến đường thật ----------
let tuyen = null
if (K === 7) {
  const raw = window.DI[SPEC.tuyen[0]][SPEC.tuyen[1]], p0 = raw.route, a = [0]; for (let i = 1; i < p0.length; i++) a.push(a[i - 1] + Math.hypot(p0[i][0] - p0[i - 1][0], p0[i][1] - p0[i - 1][1]))
  const L = a[a.length - 1], n = Math.round(L / 15), pt = []; for (let i = 0, k = 1; i <= n; i++) { const s = i / n * L; while (k < a.length - 1 && a[k] < s) k++; const f = (s - a[k - 1]) / (a[k] - a[k - 1] || 1); pt.push([mix(p0[k - 1][0], p0[k][0], f), mix(p0[k - 1][1], p0[k][1], f)]) }
  const muot = (r) => pt.map((_, i) => { let x = 0, y = 0, w = 0; for (let j = -r * 2; j <= r * 2; j++) { const q = pt[cl(i + j, 0, n)], g = Math.exp(-j * j / r / r); x += q[0] * g; y += q[1] * g; w += g } return [x / w, y / w] })
  const nét = muot(2), cam = muot(26), pos = [], sa = [], idx = [], W = SPEC.beRong || 17
  nét.forEach((q, i) => { const b = nét[Math.min(n, i + 1)], c = nét[Math.max(0, i - 1)], dx = b[0] - c[0], dn = b[1] - c[1], l = Math.hypot(dx, dn) || 1; for (const e of [-1, 1]) { pos.push(q[0] + dn / l * W * e, 2, -(q[1] - dx / l * W * e)); sa.push(i / n, e) } if (i < n) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2) } })
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(sa, 2)); g.setIndex(idx)
  const m = new T.Mesh(g, new T.ShaderMaterial({ side: T.DoubleSide, transparent: true, depthTest: false, depthWrite: false, uniforms: U, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform float uDi,uT;varying vec2 v;void main(){float e=smoothstep(1.,.72,abs(v.y)),k=smoothstep(uDi+.0008,uDi-.0008,v.x),q=fract(v.x*${(L / 110).toFixed(1)}-uT*1.6),mk=smoothstep(.12,.0,abs(q-.5-abs(v.y)*.16)-.05);vec3 a=mix(vec3(.02,.42,1.),vec3(.35,.8,1.),.3+.7*exp((v.x-uDi)*14.)*k),b=vec3(1.);float al=mix(.62,1.,k)*e;vec3 c=mix(b,a,k);c=mix(c,vec3(1.),k*mk*.8);c=mix(vec3(1.),c,smoothstep(1.,.62,abs(v.y)));gl_FragColor=vec4(c,al);\n#include <colorspace_fragment>\n}` }))
  m.renderOrder = 14; m.frustumCulled = false; S.add(m)
  const o = (f) => { const x = cl(f) * n, i = Math.min(n - 1, x | 0); return [mix(cam[i][0], cam[i + 1][0], x - i), mix(cam[i][1], cam[i + 1][1], x - i)] }
  // hướng nhìn lấy từ đoạn đường dài quanh vị trí hiện tại rồi làm mượt, để máy quay lượn chứ không giật ở ngã rẽ
  let last = null; const huong = pt.map((_, i) => { const u = o((i - 26) / n), v = o((i + 40) / n); let h = Math.atan2(v[0] - u[0], v[1] - u[1]) / rad; if (last !== null) { while (h - last > 180) h -= 360; while (h - last < -180) h += 360 } return last = h })
  const hm = huong.map((_, i) => { let x = 0, w = 0; for (let j = -60; j <= 60; j++) { const g = Math.exp(-j * j / 900); x += huong[cl(i + j, 0, n)] * g; w += g } return x / w })
  tuyen = { km: raw.km, phut: raw.phut, at: o, that: (f) => nét[Math.round(cl(f) * n)], head: (f) => { const x = cl(f) * n, i = Math.min(n - 1, x | 0); return mix(hm[i], hm[i + 1], x - i) } }
}

// ---------- kiểu 8: cây ----------
let cay = null
if (K === 8) {
  const r = seed(9), L = C.trees, geo = new T.IcosahedronGeometry(1, 1), p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const k = .86 + .28 * Math.abs(Math.sin(p.getX(i) * 7 + p.getY(i) * 5 + p.getZ(i) * 9)); p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, p.getZ(i) * k) } geo.computeVertexNormals()
  const m = new T.InstancedMesh(geo, new T.MeshLambertMaterial({ color: '#ffffff', transparent: true }), L.length), M = new T.Matrix4(), q = new T.Quaternion(), c = new T.Color(); m.castShadow = true; m.frustumCulled = false; m.renderOrder = 9; S.add(m, new T.HemisphereLight('#dfeefa', '#8a7a58', 1.5)); sun.intensity = 2.6
  const info = L.map(([x, n, s], i) => { c.setHSL(.24 + .08 * r(), .42 + .16 * r(), .23 + .13 * r()); m.setColorAt(i, c); return [x, n, s * (4.6 + 2.2 * r()), r(), r() * 6.3] })
  cay = (t) => info.forEach(([x, n, s, e, a], i) => { const g = U.uGo.value, k = back(cl((t - Math.hypot(x - g.x, -n - g.y) / 1000 * .42 - e * .25) / .45)) * s + 1e-3; q.setFromAxisAngle(new T.Vector3(0, 1, 0), a); M.compose(new T.Vector3(x, k * .95, -n), q, new T.Vector3(k, k * 1.12, k)); m.setMatrixAt(i, M); if (i === info.length - 1) m.instanceMatrix.needsUpdate = true })
}

// ---------- kiểu 9: mây, mưa, cầu vồng ----------
let troi = null
if (K === 9) {
  const N = 22, A = SPEC.may.day, B = SPEC.may.dinh, uL = V(new T.Color(1, 1, 1)), uK = V(1), tang = []
  for (let i = 0; i < N; i++) {
    const f = i / (N - 1), m = new T.Mesh(new T.PlaneGeometry(44000, 44000).rotateX(-Math.PI / 2), new T.ShaderMaterial({ side: T.DoubleSide, transparent: true, depthWrite: false, uniforms: { ...U, ...xU, uL, uK, uF: V(f) }, vertexShader: 'varying vec3 vP;void main(){vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
      fragmentShader: HAZE + MAY + `uniform float uF,uT,uK;uniform vec3 uL;varying vec3 vP;void main(){float d=may(vP.xz+vec2(uF*260.,uF*140.),uT)-(1.-uCov)-abs(uF-.32)*.16*(1.+uF);float x=distance(vP,cameraPosition);float a=smoothstep(0.,.085,d)*.42*uK*smoothstep(150.,900.,x);if(a<.004)discard;
vec2 pp=vP.xz+vec2(uF*260.,uF*140.);float lit=clamp(.42+.3*uF+(may(pp,uT)-may(pp+vec2(-330.,250.),uT))*4.5+(may(pp,uT)-may(pp+vec2(-90.,70.),uT))*3.,0.,1.);vec3 c=mix(vec3(.50,.57,.67),vec3(1.,.985,.96),lit)*uL;c=mix(c,uHz,uHa*(1.-exp(-x/16000.)));gl_FragColor=vec4(c,a);
#include <colorspace_fragment>
}` }))
    m.position.y = mix(A, B, f); m.frustumCulled = false; S.add(m); tang.push(m)
  }
  const mua = el('canvas', '', document.body); mua.width = 1080; mua.height = 1920; mua.style.cssText = 'position:absolute;inset:0;pointer-events:none'; $('bloom').after(mua); const g = mua.getContext('2d')
  const suong = el('div', 'full', document.body); $('bloom').after(suong); const vong = el('div', 'full', document.body); $('bloom').after(vong); vong.style.cssText = 'position:absolute;inset:0;mix-blend-mode:screen;background:radial-gradient(circle at 46% 1390px,transparent 868px,rgba(120,70,220,.55) 892px,rgba(50,110,255,.6) 912px,rgba(40,200,170,.6) 934px,rgba(120,220,60,.6) 952px,rgba(255,225,60,.65) 972px,rgba(255,140,40,.65) 992px,rgba(255,60,50,.55) 1012px,transparent 1040px);-webkit-mask-image:linear-gradient(180deg,#000 0,#000 560px,transparent 820px);filter:blur(5px)'
  const giot = (() => { const r = seed(31); return Array.from({ length: 620 }, () => [r() * 1300 - 110, r() * 2300, .35 + .65 * r()]) })()
  const cv = curve(SPEC.may.phu.map((k) => [k.t, k.v])), mw = curve(SPEC.may.mua.map((k) => [k.t, k.v])), nang = curve(SPEC.may.nang.map((k) => [k.t, k.v])), cvong = curve(SPEC.may.cauVong.map((k) => [k.t, k.v]))
  // chớp chỉ loé dịu một nhịp rồi tắt dần: nháy nhanh toàn màn hình có thể gây hại cho người nhạy cảm ánh sáng
  troi = (t) => {
    $('shade').style.opacity = .7; const y = cam.position.y, s = nang(t), m = mw(t), ch = (SPEC.may.chop || []).reduce((v, q) => Math.max(v, t >= q ? Math.min(1, (t - q) / .1 + .2) * Math.exp(-(t - q) * 5) * .42 : 0), 0)
    U.uCov.value = cv(t); U.uWet.value = curve([[SPEC.may.uot[0], 0], [SPEC.may.uot[1], 1]])(t) * mix(1, .55, cl((s - .5) * 2)); uK.value = 1
    U.uSc.value.copy(col('#8591a0', '#fff2dc', s)).multiplyScalar(1 + ch * 1.2); U.uAc.value.copy(col('#93a0b0', '#93acc6', s)).multiplyScalar(1 + ch); U.uLm.value.copy(col('#8b95a3', '#ffffff', s)).multiplyScalar(1 + ch * 1.1)
    U.uHz.value.copy(col('#6f7b88', '#bcd5e8', s)).multiplyScalar(1 + ch * .8); skyU.b.value.copy(U.uHz.value); skyU.a.value.copy(col('#4a5563', '#3f83c4', s)).multiplyScalar(1 + ch); uL.value.copy(col('#8f98a5', '#ffffff', s)).multiplyScalar(1 + ch * .7)
    U.uHa.value = mix(.95, .8, s); U.uHd.value = mix(9000, 26000, s); shMat.opacity = .42 * s * (1 - cl(U.uCov.value - .5))
    const up = y > (A + B) / 2; tang.forEach((q, i) => { q.renderOrder = 20 + (up ? i : N - i) })
    const f = cl(1 - Math.abs(y - mix(A, B, .4)) / (B - A) / .62), z = ease(f) * cl(U.uCov.value * 1.7 - .35); suong.style.cssText = `position:absolute;inset:0;background:#${col('#8f99a6', '#e9f1f7', s).getHexString()};opacity:${.97 * z}`
    vong.style.opacity = cvong(t); g.clearRect(0, 0, 1080, 1920)
    if (m > .01) { g.lineCap = 'round'; for (const [x, y0, d] of giot) { if (d < 1 - m * .75) continue; const v = 2600 + 2400 * d, yy = (y0 + v * t) % 2300 - 200, l = 60 + 120 * d; g.strokeStyle = `rgba(214,228,242,${(.1 + .32 * d) * m})`; g.lineWidth = 1 + 2.2 * d; g.beginPath(); g.moveTo(x - yy * .06, yy); g.lineTo(x - (yy + l) * .06, yy + l); g.stroke() } }
    if (ch > .02) { g.fillStyle = `rgba(225,235,255,${ch * .3})`; g.fillRect(0, 0, 1080, 1920) }
  }
}

// ---------- chữ ----------
$('src').textContent = SPEC.src || ''
const heads = (SPEC.heads || []).map((h) => { const e = el('div', 'head', $('heads')); return { ...h, e, l: h.lines.map((l) => ({ ...l, e: el('div', l.kind, e, l.text) })) } })
const pins = (SPEC.pins || []).map((p) => { const e = el('div', 'pin', $('pins')); return { ...p, e, i: el('i', '', e), u: el('u', '', e), b: el('div', 'box', e, (p.small ? `<small>${p.small}</small>` : '') + `<b>${p.text}</b>`) } })
const dao = K === 1 ? [[112, 16.5, 'Quần đảo Hoàng Sa'], [114.2, 9.9, 'Quần đảo Trường Sa']].map(([lo, la, s]) => { const e = el('div', 'dao', $('pins')); el('s', '', e); el('p', '', e, `${s}<br>(Việt Nam)`); return { e, at: enu(lo, la) } }) : []
let yr, bar
if (K === 2) {
  yr = el('div', 'year', $('heads')); bar = el('div', '', $('heads')); bar.id = 'bar'; bar.f = el('b', '', bar); bar.d = el('i', '', bar)
  const n = SPEC.nam[1] - SPEC.nam[0]; for (let i = 0; i <= n; i++) if (i % 3 === 0) el('span', '', bar, SPEC.nam[0] + i).style.left = i / n * 100 + '%'
}
let hud
if (K === 4) {
  const h = $('hud'); hud = { h }
  for (const [x, y, b] of [[54, 130, 'border-right:0;border-bottom:0'], [956, 130, 'border-left:0;border-bottom:0'], [54, 1740, 'border-right:0;border-top:0'], [956, 1740, 'border-left:0;border-top:0']]) el('div', 'k', h).style.cssText += `left:${x}px;top:${y}px;${b}`
  hud.a = el('p', '', h); hud.a.style.cssText = 'left:80px;top:1640px'; hud.b = el('p', '', h); hud.b.style.cssText = 'right:80px;top:1640px;text-align:right'
}
let dem6, dem7, the
if (K === 6) { dem6 = el('div', 'gio', $('heads')); dem6.b = [['5 phút', '#0fbf78'], ['10 phút', '#f7b51c'], ['15 phút', '#f0523a']].map(([s, c]) => { const e = el('div', '', dem6, `<i style="background:${c}"></i>${s}`); return e }) }
if (K === 7) { dem7 = el('div', 'km', $('heads')); dem7.a = el('b', '', dem7); dem7.b = el('span', '', dem7); dem7.c = el('div', 'cham', $('pins')) }
if (K === 10) the = SPEC.the.map((h, i) => { const e = el('div', 'the', $('heads')); e.style.top = h.top + 'px'; el('h3', '', e, h.ten); const w = el('div', 'o', e); return { e, h, o: h.muc.map((m) => { const c = el('div', m.hon ? 'hon' : '', w, `<small>${m.ten}</small><b></b>`); return { m, b: c.lastChild } }) } })
const vv = new T.Vector3()
const scr = (x, y, z) => { vv.set(x, y, z).project(cam); return [(vv.x + 1) * 540, (1 - vv.y) * 960, vv.z] }

// ---------- từng khung hình ----------
const camC = ['at0', 'at1', 'y', 'dist', 'pitch', 'head'].map((k) => curve(SPEC.cam.map((c) => [c.t, k === 'at0' ? c.at[0] : k === 'at1' ? c.at[1] : k === 'y' ? c.y || 0 : k === 'dist' ? Math.log(c.dist) : k === 'head' ? c.head || 0 : c[k]])))
const night = curve((SPEC.dem || [{ t: 0, v: 0 }, { t: END, v: 0 }]).map((k) => [k.t, k.v]))
const col = (a, b, k) => new T.Color(a).lerp(new T.Color(b), cl(k)), tri = (a, b, c, k) => k < .45 ? col(a, b, k / .45) : col(b, c, (k - .45) / .55)
const bl = $('bloom').getContext('2d')
cam.fov = SPEC.fov || 38
function seek(t) {
  let [x, n, y, ld, pi, he] = camC.map((f) => f(t))
  if (K === 7) { const m = SPEC.moc, u = cl((t - m.di) / (m.toi - m.di)), f = u < .12 ? u * u / .24 / .9 : u > .92 ? 1 - (1 - u) ** 2 / .16 / .9 : (u - .06) / .9; tuyen.f = cl(f); U.uDi.value = tuyen.f; const a = tuyen.at(tuyen.f + .012); x += a[0]; n += a[1]; he += tuyen.head(tuyen.f) }
  const d = Math.exp(ld), p = pi * rad, h = he * rad
  U.uT.value = t; gU.uFar.value = d
  cam.position.set(x - Math.sin(h) * Math.cos(p) * d, y + Math.sin(p) * d, -n + Math.cos(h) * Math.cos(p) * d)
  cam.up.set(Math.sin(h) * Math.sin(p), Math.cos(p), -Math.cos(h) * Math.sin(p)); cam.lookAt(x, y, -n)
  cam.near = Math.max(5, d * .04); cam.far = K === 1 ? 3e8 : 4e5; cam.updateProjectionMatrix(); cam.updateMatrixWorld()
  const g = SPEC.moc?.nha; if (g) { U.uG.value = t - g.t; U.uGs.value = g.lan / 1000; if (g.at) U.uGo.value.set(g.at[0], -g.at[1]); U.uGh.value = g.thapSau || 0 }
  if (K === 1) {
    const q = (1 - ease(t / (SPEC.moc.quay || 1.8))) * -.42, far = ease((Math.log(d) - Math.log(3e5)) / (Math.log(5e6) - Math.log(3e5)))
    world.rotation.set(0, 0, 0); const ax = new T.Vector3(0, s0, -c0); world.quaternion.setFromAxisAngle(ax, -q); world.position.set(0, -RE, 0).sub(new T.Vector3(0, -RE, 0).applyQuaternion(world.quaternion))
    globe.gL.value = far; globe.gK.value = ease((Math.log(d) - Math.log(1.1e6)) / (Math.log(5e6) - Math.log(1.1e6))); globe.may.material.uniforms.uA.value = .9 * ease((Math.log(d) - Math.log(5e5)) / (Math.log(6e6) - Math.log(5e5))) ; globe.may.material.uniforms.uOff.value = .02 + t * .002
    globe.sao.material.opacity = far; skyU.o.value = 1 - ease((Math.log(d) - Math.log(4e4)) / 2.5); U.uHa.value = .9 * (1 - ease((Math.log(d) - Math.log(9e3)) / 1.6)) * ease((84 - pi) / 45)
    const near = d < 60000; bMesh.visible = near && U.uG.value > 0; shadowPlane.visible = bMesh.visible; shMat.opacity = .42 * out(U.uG.value / .8)
  }
  if (K === 2) {
    const a = SPEC.moc.tu, s = SPEC.moc.moi, n = years.length, f = cl((t - a) / s, 0, n - 1), i = Math.min(n - 2, Math.floor(f)), w = f >= n - 1 ? 1 : ease((f - i - (1 - .62)) / .62)
    gU.tA.value = years[i]; gU.tB.value = years[i + 1]; gU.uWipe.value = -.02 + 1.04 * w; const c = i + (w > .5 ? 1 : 0)
    yr.textContent = SPEC.nam[0] + c; const pop = 1 + .07 * (1 - out((t - a - (c - .3) * s) / .3)) * (c ? 1 : 0); yr.style.transform = `scale(${pop})`; yr.style.opacity = out(t / .3)
    const pc = cl((i + w) / (n - 1)) * 100 + '%'; bar.f.style.width = pc; bar.d.style.left = pc; bar.style.opacity = out(t / .4); U.uHa.value = .25
    let L = $('hud').firstChild || el('div', '', $('hud')); const wx = gU.uWipe.value * 1080, on = w > .01 && w < .99 ? 1 : 0; L.style.cssText = `position:absolute;top:0;bottom:0;width:5px;left:${wx - 2}px;opacity:${on * .9};background:#fff;box-shadow:0 0 26px 8px rgba(255,255,255,.55)`
  }
  if (K === 3) {
    const v = night(t); U.uN.value = v; const el2 = mix(38, 4, cl(v / .5)) * rad, az = mix(250, 285, cl(v / .5)) * rad
    U.uSun.value.set(Math.sin(az) * Math.cos(el2), Math.sin(el2), -Math.cos(az) * Math.cos(el2)); U.uSc.value.copy(tri('#fff4e2', '#ffb27a', '#30406a', v)); U.uAc.value.copy(tri('#8fa6bd', '#7d6f8f', '#1a2440', v))
    U.uHz.value.copy(tri('#bcd2e2', '#e39a6c', '#0c1730', v)); skyU.b.value.copy(U.uHz.value); skyU.a.value.copy(tri('#4583bb', '#5b6296', '#03060f', v)); U.uHa.value = mix(.85, .75, v); shMat.opacity = .45 * (1 - cl(v / .5)); cars(t, cl((v - .35) / .3)); $('shade').style.opacity = 1
  }
  if (K === 4) {
    const m = SPEC.moc; U.uRad.value = t < m.quet ? -100 : 6800 * Math.pow(cl((t - m.quet) / m.dai), 1.25); U.uSwp.value = -t * 2.4 + 1.2; U.uSwA.value = ease((t - m.quet - m.dai * .7) / .6); U.uHz.value.set('#03141d'); U.uHa.value = .8; skyU.a.value.set('#01060b'); skyU.b.value.set('#04202c')
    const k = ease((t - m.quet) / m.dai); hud.h.style.opacity = out(t / .3); hud.a.innerHTML = `${LAT.toFixed(4)}° B<br>${LON.toFixed(4)}° Đ`; hud.b.innerHTML = `${Math.round(bCount * k).toLocaleString('vi-VN')} khối nhà 3D<br>Bán kính ${(Math.min(4, cl(U.uRad.value, 0, 1e4) / 1000)).toFixed(1).replace('.', ',')} km`
  }
  if (K === 5) {
    const a = out(t / 1.1), q = mix(SPEC.moc.xoay[0], SPEC.moc.xoay[1], t / END + .12 * Math.sin(Math.PI * t / END)) * rad - (1 - a) * 1.1; slab.rotation.y = q; slab.scale.setScalar(mix(.55, 1, a)); slab.position.y = mix(-1400, 0, a) + Math.sin(t * 1.6) * 22
    slab.bong.rotation.y = q; slab.bong.scale.setScalar(mix(.4, 1, a)); slab.bong.position.y = -slab.D - 260; slab.bong.material.opacity = a; U.uHa.value = 0; U.uSc.value.set('#fff3df').multiplyScalar(1.05); U.uAc.value.set('#a9bccb')
    slab.updateMatrixWorld(true)
  }
  if (K === 6) {
    const m = SPEC.moc; U.uMin.value = t < m.lan ? 0 : 15.4 * ((u) => u * (1.35 - .35 * u))(cl((t - m.lan) / m.dai)); U.uHa.value = .7; U.uHz.value.set('#7f95a6'); skyU.b.value.copy(U.uHz.value); shMat.opacity = .5
    dem6.style.opacity = out((t - .3) / .4); dem6.b.forEach((e, i) => { const k = out((U.uMin.value - i * 5 - .05) / 1.2); e.style.opacity = mix(.38, 1, k); e.style.transform = `scale(${mix(.92, 1, k)})` })
  }
  if (K === 7) {
    U.uSun.value.set(-.62, .5, .5).normalize(); U.uSc.value.set('#ffeccb'); U.uAc.value.set('#93a9c2'); U.uHa.value = .95; U.uHd.value = 15000; U.uHz.value.set('#c6d8e4'); skyU.b.value.copy(U.uHz.value); skyU.a.value.set('#5c96c8'); shMat.opacity = .45
    dem7.style.opacity = out((t - .3) / .4); dem7.a.textContent = (tuyen.km * tuyen.f).toFixed(1).replace('.', ',') + ' km'; dem7.b.textContent = `khoảng ${Math.round(tuyen.phut * tuyen.f)} phút đi xe`; const h = tuyen.that(tuyen.f), [sx, sy] = scr(h[0], 3, -h[1]); dem7.c.style.transform = `translate(${sx}px,${sy}px) scale(${1 + .08 * Math.sin(t * 9)})`
  }
  if (K === 8) {
    const m = SPEC.moc; U.uS.value.set((t - m.nuoc) * 1.25, (t - m.duong) * 1.15, (t - m.cay) * 1.15); cay((t - m.cay) * 1.1); U.uSun.value.set(-.6, .55, .42).normalize(); U.uSc.value.set('#fff0d6'); U.uAc.value.set('#9db2c6'); U.uHz.value.set('#cfdde4'); U.uHa.value = .9; U.uHd.value = 17000; $('shade').style.opacity = .75; skyU.b.value.copy(U.uHz.value); skyU.a.value.set('#8fb9d8'); shMat.opacity = .42
  }
  if (K === 9) troi(t)
  if (K === 10) {
    slabs.forEach((b, i) => { const a = out((t - i * .22) / 1.05), q = mix(SPEC.moc.xoay[0], SPEC.moc.xoay[1], t / END) * rad - (1 - a) * 1.2; b.rotation.y = q; b.scale.setScalar(mix(.4, 1, a)); b.position.set(b.khoi.x || 0, b.khoi.y + mix(-900, 0, a) + Math.sin(t * 1.5 + i * 2) * 14, 0); b.visible = a > .01; b.bong.rotation.y = q; b.bong.scale.setScalar(mix(.3, 1, a)); b.bong.position.set(b.khoi.x || 0, b.khoi.y - b.D - 130, 0); b.bong.material.opacity = a * .8; b.updateMatrixWorld(true) })
    U.uHa.value = 0; U.uSc.value.set('#fff3df').multiplyScalar(1.05); U.uAc.value.set('#a9bccb')
    for (const c of the) { const k = out((t - c.h.tu) / .5); c.e.style.opacity = k; c.e.style.transform = `translateY(${(1 - k) * 40}px)`; for (const [i, o] of c.o.entries()) { const u = out((t - c.h.tu - .25 - i * .2) / .9); o.b.textContent = `${Math.max(1, Math.round(o.m.phut * u))} phút` } c.e.classList.toggle('xong', t > SPEC.moc.xet) }
  }
  if (sun.castShadow) PHONG ? shadowBox([0, 0], K === 5 ? slab.w * .75 : 4200) : shadowBox(SPEC.moc.bong || [x, n], SPEC.moc.bongRong || (K === 7 ? 3400 : 4600))
  R.render(S, cam)
  bl.globalCompositeOperation = 'copy'; const bk = K === 4 ? .75 : K === 3 ? cl((U.uN.value - .3) * 2) * .55 : 0; bl.canvas.style.opacity = bk
  if (bk) { bl.filter = 'contrast(1.5) brightness(.85) blur(5px)'; bl.drawImage(R.domElement, 0, 0, 270, 480); bl.filter = 'none' }
  for (const q of heads) {
    const v = t >= q.from && t < q.to + .25; q.e.style.display = v ? '' : 'none'; if (!v) continue; q.e.style.opacity = 1 - cl((t - q.to) / .25)
    for (const l of q.l) { const a = out((t - q.from - (l.at || 0)) / .45); l.e.style.opacity = a; l.e.style.transform = `translateY(${(1 - a) * 34}px) scale(${mix(l.kind === 'to' ? 1.12 : 1, 1, a)})` }
  }
  for (const q of pins) {
    const a = out((t - q.from) / .5) * (1 - cl((t - (q.to ?? 99)) / .25)); q.e.style.display = a > .01 ? '' : 'none'; if (a <= .01) continue
    let P = [q.at[0], q.at[1], -q.at[2]]; if (slab) { const b = slabs[q.khoi || 0]; P = b.localToWorld(new T.Vector3(q.at[0] - b.khoi.at[0], q.at[1], -q.at[2] + b.khoi.at[1])).toArray() }
    const [sx, sy] = scr(...P), L = (q.lift || 150) * a; q.e.style.transform = `translate(${sx}px,${sy}px)`; q.i.style.height = L + 'px'; q.i.style.top = -L + 'px'; q.b.style.top = -L + 'px'; q.e.style.opacity = a; const hw = (q.w ||= q.b.offsetWidth) / 2 + 24; q.b.style.left = (sx > -40 && sx < 1120 ? cl(sx, hw, 1080 - hw) - sx : 0) + 'px' // nhãn không bị cắt ở mép màn hình
  }
  for (const q of dao) { const a = ease((Math.log(d) - Math.log(5e5)) / .5), P = new T.Vector3(...q.at).applyQuaternion(world.quaternion).add(world.position), [sx, sy] = scr(P.x, P.y, P.z); q.e.style.opacity = a; q.e.style.transform = `translate(${sx}px,${sy}px)` }
}
window.seek = seek
seek(0); window.READY = true
