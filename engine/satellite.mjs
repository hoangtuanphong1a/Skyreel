// Chụp ảnh vệ tinh tĩnh theo từng mức zoom nguyên cho cảnh "bay từ vệ tinh".
// Chạy: node satellite.mjs --lon 108.2274 --lat 16.0906 --out <thư mục> [--zmin 12] [--zmax 18] [--w 1080] [--h 1920] [--scale 2]
// Ra: <out>/z<NN>.jpg (kích thước w*scale x h*scale, tâm đúng toạ độ) và <out>/manifest.json.
// In ra stdout: "progress <i> <n>", "done <manifest>", "warn <thông điệp>", "error <thông điệp>".
//
// Vì sao chụp tĩnh thay vì quay từng khung: chỉ cần ~7 lần chụp thay vì 180, nhanh hơn nhiều.
// Ảnh chụp ở mật độ 2x nên khi compose thu nhỏ về 1080 thì mép đường mịn (khử răng cưa),
// và khi phóng một mức lên tối đa 2 lần thì vẫn là 1 điểm ảnh gốc cho 1 điểm ảnh ra (không nhoè).
import puppeteer from 'puppeteer-core'
import { existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join, resolve } from 'node:path'

function args() {
  const a = process.argv.slice(2), o = {}
  for (let i = 0; i < a.length; i += 2) o[a[i].replace(/^--/, '')] = a[i + 1]
  if (!o.lon || !o.lat || !o.out) { console.log('error thiếu --lon, --lat hoặc --out'); process.exit(2) }
  return o
}

function chrome() {
  if (process.env.CHROME) return process.env.CHROME
  const base = join(homedir(), '.cache', 'puppeteer', 'chrome-headless-shell')
  for (const v of readdirSync(base).sort().reverse())
    for (const inner of readdirSync(join(base, v))) {
      const bin = join(base, v, inner, process.platform === 'win32' ? 'chrome-headless-shell.exe' : 'chrome-headless-shell')
      if (existsSync(bin)) return bin
    }
  throw new Error('Không thấy chrome-headless-shell (đặt biến CHROME)')
}

const TILES = 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}'

const page = (W, H, center, z0) => `<!doctype html><html><head>
<link href="https://cdn.jsdelivr.net/npm/maplibre-gl@5.24.0/dist/maplibre-gl.css" rel="stylesheet">
<script src="https://cdn.jsdelivr.net/npm/maplibre-gl@5.24.0/dist/maplibre-gl.js"></script>
<style>*{margin:0}html,body,#map{width:${W}px;height:${H}px;overflow:hidden;background:#05070d}.maplibregl-control-container{display:none!important}</style>
</head><body><div id="map"></div><script>
var map=new maplibregl.Map({container:'map',style:{version:8,
  sources:{s:{type:'raster',tiles:[${JSON.stringify(TILES)}],tileSize:256,maxzoom:19}},
  layers:[{id:'bg',type:'background',paint:{'background-color':'#05070d'}},{id:'s',type:'raster',source:'s',paint:{'raster-fade-duration':0}}]},
  center:${JSON.stringify(center)},zoom:${z0},interactive:false,attributionControl:false,fadeDuration:0,preserveDrawingBuffer:true});
window.__ready=new Promise(function(r){map.on('load',r)});
window.__go=function(z,ms){return new Promise(function(res){var done=false;function fin(t){if(!done){done=true;res(t)}}
  map.once('idle',function(){fin(false)});map.jumpTo({center:${JSON.stringify(center)},zoom:z});
  setTimeout(function(){fin(!map.areTilesLoaded())},ms)})};
</script></body></html>`

async function main() {
  const o = args()
  const center = [+o.lon, +o.lat]
  const zmin = +(o.zmin || 12), zmax = +(o.zmax || 18)
  const W = +(o.w || 1080), H = +(o.h || 1920), scale = +(o.scale || 2)
  for (const [k, v] of Object.entries({ lon: center[0], lat: center[1], zmin, zmax, W, H, scale }))
    if (!Number.isFinite(v)) { console.log(`error tham số sai: ${k}`); process.exit(2) }
  const out = resolve(o.out)
  mkdirSync(out, { recursive: true })

  const browser = await puppeteer.launch({
    executablePath: chrome(), headless: true,
    args: ['--no-sandbox', '--hide-scrollbars', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--enable-webgl'],
  })
  try {
    const p = await browser.newPage()
    await p.setViewport({ width: W, height: H, deviceScaleFactor: scale })
    await p.setContent(page(W, H, center, zmin), { waitUntil: 'load' })
    await p.evaluate(() => window.__ready)
    const levels = []
    const n = zmax - zmin + 1
    for (let z = zmin, i = 0; z <= zmax; z++, i++) {
      const timedOut = await p.evaluate((zz) => window.__go(zz, 20000), z)
      if (timedOut) console.log(`warn zoom ${z}: tile chưa tải hết sau 20 giây`)
      const img = `z${String(z).padStart(2, '0')}.jpg`
      await p.screenshot({ path: join(out, img), type: 'jpeg', quality: 92 })
      levels.push({ z, img })
      console.log(`progress ${i + 1} ${n}`)
    }
    const manifest = { center, w: W, h: H, scale, levels, credit: 'Esri, Maxar, Earthstar Geographics' }
    writeFileSync(join(out, 'manifest.json'), JSON.stringify(manifest, null, 2))
    console.log(`done ${join(out, 'manifest.json')}`)
  } finally {
    await browser.close()
  }
}

main().catch((e) => { console.log(`error ${e.message}`); process.exit(1) })
