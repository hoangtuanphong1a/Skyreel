// node khuon.mjs <thư mục ra> tong:san tong:tho tong:xong khach:xong ...   chụp khuôn 3D để làm ảnh tham chiếu
import puppeteer from 'puppeteer-core'
import { writeFileSync, mkdirSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { resolve } from 'node:path'
const [d, ...L] = process.argv.slice(2); mkdirSync(d, { recursive: true })
const b = await puppeteer.launch({ executablePath: process.env.CHROME, args: ['--allow-file-access-from-files', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--enable-webgl'] })
const p = await b.newPage(); p.on('pageerror', (e) => console.log('error', e.message)); p.on('console', (m) => m.type() === 'error' && console.log(m.text()))
await p.goto(pathToFileURL(resolve('styles/phoi-canh/khuon.html')).href + (L[0].endsWith(':ma') || L[0].endsWith(':do') ? '?ma' : '')); await p.waitForFunction(() => window.READY, { timeout: 60000 })
for (const a of L) { const [t, c] = a.split(':'); const m = c === 'ma' || c === 'do' || c === 'mat' || c === 'tm' || c === 'tv'; writeFileSync(`${d}/${t}-${c}.${m ? 'png' : 'jpg'}`, Buffer.from((await p.evaluate((t, c, m) => (m ? maSo : chup)(t, c), t, c, m)).split(',')[1], 'base64')) }
await b.close(); console.log('done')
