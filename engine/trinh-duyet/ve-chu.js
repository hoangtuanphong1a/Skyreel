/**
 * Vẽ lớp chữ của styles/ban-do-3d/compose.html (ghim, bảng giá, ảnh, tiêu đề, phụ đề) lên canvas để mã hoá video.
 * Trang gốc vẫn tính chuyển động: gọi seek(t) trước, rồi hàm này đọc trạng thái phần tử và vẽ lại y như vậy.
 * Đổi CSS trong compose.html thì sửa số tương ứng ở đây; kiểm bằng render-gpu.mjs --soat.
 */
const VANG = '#ffc861', XANH = '#57d6cb'

export function layer(w) {
  const doc = w.document, $ = (id) => doc.getElementById(id)
  const cv = doc.createElement('canvas'); cv.width = 1080; cv.height = 1920
  const g = cv.getContext('2d')
  const num = (s, re, d) => { const m = s && s.match(re); return m ? +m[1] : d }
  const scaleOf = (s) => num(s, /scale\(([-\d.e]+)\)/, 1), tyOf = (s) => num(s, /translateY\(([-\d.e]+)px\)/, 0), op = (e) => (e.style.opacity === '' ? 1 : +e.style.opacity)
  const shown = (e) => e.style.display !== 'none' && op(e) > 0
  const vang = (e) => e.classList.contains('vang')

  const vig = doc.createElement('canvas'); vig.width = 1080; vig.height = 1920
  { const c = vig.getContext('2d'); c.translate(540, 1920 * .52); c.scale(810, 1248); const r = c.createRadialGradient(0, 0, 0, 0, 0, 1); r.addColorStop(.55, 'rgba(2,6,14,0)'); r.addColorStop(1, 'rgba(2,6,14,.55)'); c.fillStyle = r; c.fillRect(-2, -2, 4, 4) }
  const shade = g.createLinearGradient(0, 0, 0, 1920)
  for (const [y, a] of [[0, .82], [330, .5], [700, 0], [1300, 0], [1920, .6]]) shade.addColorStop(y / 1920, `rgba(4,10,20,${a})`)

  const grad = (y0, y1, ...s) => { const q = g.createLinearGradient(0, y0, 0, y1); for (const [k, c] of s) q.addColorStop(k, c); return q }
  const shadow = (y = 0, blur = 0, c = 'transparent') => { g.shadowOffsetY = y; g.shadowBlur = blur; g.shadowColor = c }
  const font = (f, ls = 0) => { g.font = f + ',sans-serif'; g.letterSpacing = ls + 'px' }
  /** chân chữ của một dòng cao lh, đỉnh ở y */
  const base = (y, lh) => { const m = g.measureText('Ấ'); return y + (lh - m.fontBoundingBoxAscent - m.fontBoundingBoxDescent) / 2 + m.fontBoundingBoxAscent }
  const text = (s, x, y, lh) => g.fillText(s, x, base(y, lh))
  const wrap = (s, max) => { const o = []; let l = ''; for (const x of s.split(' ')) { const k = l ? l + ' ' + x : x; if (l && g.measureText(k).width > max) { o.push(l); l = x } else l = k } return l ? [...o, l] : o }
  /** như text-wrap: balance: bề rộng nhỏ nhất vẫn giữ số dòng */
  const balance = (s, max) => { const n = wrap(s, max).length; if (n < 2) return wrap(s, max); let a = 0, b = max; while (b - a > 1) { const m = (a + b) / 2; if (wrap(s, m).length > n || wrap(s, m).some((l) => g.measureText(l).width > m)) a = m; else b = m } return wrap(s, b) }
  const panel = (x, y, ww, h, r, bw, stroke, fill) => { // viền nằm trong khung như box-sizing: border-box
    g.beginPath(); g.roundRect(x, y, ww, h, r); g.fillStyle = fill; g.fill(); shadow()
    g.beginPath(); g.roundRect(x + bw / 2, y + bw / 2, ww - bw, h - bw, r - bw / 2); g.lineWidth = bw; g.strokeStyle = stroke; g.stroke()
  }
  const size = new WeakMap(), sizeOf = (e) => { let s = size.get(e); if (!s) { s = [e.offsetWidth, e.offsetHeight]; if (s[0]) size.set(e, s) } return s }

  function pin(d) {
    const m = d.style.transform.match(/translate\(([-\d.e]+)px, ?([-\d.e]+)px\)/); if (!m) return
    const [i, , b] = d.children, y = vang(d), c = y ? VANG : XANH, hgt = parseFloat(i.style.height) || 0
    g.save(); g.globalAlpha = op(d); g.translate(+m[1], +m[2])
    g.fillStyle = c; g.fillRect(-1.5, -hgt, 3, hgt)
    g.beginPath(); g.arc(0, 0, 9, 0, 7); g.fill(); g.beginPath(); g.arc(0, 0, 4, 0, 7); g.fillStyle = '#fff'; g.fill()
    const s = scaleOf(b.style.transform), a = op(b)
    if (s > 0 && a > 0) {
      const [ww, h] = sizeOf(b), top = b.querySelector('small')
      g.globalAlpha *= a; g.translate(parseFloat(b.style.left) || 0, -hgt); g.scale(s, s)
      shadow(8, 22, 'rgba(0,0,0,.5)'); panel(-ww / 2, -h, ww, h, 10, 2, c, y ? grad(-h, 0, [0, '#5a3a0c'], [1, '#2e1d06']) : grad(-h, 0, [0, '#0f3d4c'], [1, '#08222f']))
      let q = -h + 10
      if (top) { font('600 23px BVP'); g.fillStyle = y ? '#ffe7b5' : '#c9f3ee'; text(top.textContent, 0, q, 29); q += 29 }
      font('800 33px BVP'); g.fillStyle = '#fff'; text(b.querySelector('b').textContent, 0, q, 40)
    }
    g.restore()
  }

  function card(d) {
    const y = vang(d), x = parseFloat(d.style.left), t = parseFloat(d.style.top), ww = parseFloat(d.style.width), h = parseFloat(d.style.height), s = scaleOf(d.style.transform)
    g.save(); g.globalAlpha = op(d); g.translate(x + ww / 2, t + h / 2 + tyOf(d.style.transform)); g.scale(s, s)
    shadow(14, 40, 'rgba(0,0,0,.5)')
    panel(-ww / 2, -h / 2, ww, h, 18, 2, y ? VANG : XANH, y ? grad(-h / 2, h / 2, [0, 'rgba(96,62,12,.96)'], [1, 'rgba(44,28,6,.97)']) : grad(-h / 2, h / 2, [0, 'rgba(16,66,80,.95)'], [1, 'rgba(7,30,42,.96)']))
    let q = -h / 2 + 22
    for (const e of d.children) {
      if (e.tagName === 'B') { font(`800 ${y ? 104 : 58}px BVP`); g.fillStyle = y ? '#ffd98a' : '#fff'; const lh = y ? 124 : 82; text(e.textContent, 0, q, lh); q += lh } else { font('600 31px BVP'); g.fillStyle = '#d6f5f1'; for (const l of wrap(e.textContent, ww - 4)) { text(l, 0, q, 42); q += 42 } }
    }
    g.restore()
  }

  function photo(d) {
    const im = d.querySelector('img'), p = d.querySelector('p'), [ww, h] = sizeOf(d)
    g.save(); g.globalAlpha = op(d); g.translate(90, 520 + tyOf(d.style.transform))
    shadow(18, 50, 'rgba(0,0,0,.55)'); panel(0, 0, ww, h, 18, 2, vang(d) ? VANG : XANH, '#06141e')
    g.beginPath(); g.roundRect(2, 2, ww - 4, h - 4, 16); g.clip()
    if (im.naturalWidth) {
      const W = ww - 4, H = 680, z = scaleOf(im.style.transform), dx = num(im.style.transform, /translateX\(([-\d.e]+)px\)/, 0), k = Math.max(W / im.naturalWidth, H / im.naturalHeight), iw = W / k, ih = H / k
      g.save(); g.beginPath(); g.rect(2, 2, W, H); g.clip(); g.translate(2 + W / 2, 2 + H / 2); g.scale(z, z); g.drawImage(im, (im.naturalWidth - iw) / 2, (im.naturalHeight - ih) / 2, iw, ih, -W / 2 + dx, -H / 2, W, H); g.restore()
    }
    if (p) { font('600 34px BVP'); g.fillStyle = '#e8fbf8'; wrap(p.textContent, ww - 56).forEach((l, i) => text(l, ww / 2, 698 + i * 46, 46)) }
    g.restore()
  }

  function head(d) {
    const top = d.offsetTop
    for (const l of d.children) {
      const a = op(d) * op(l); if (!a) continue
      const h = l.offsetHeight, y = top + l.offsetTop, to = l.classList.contains('to'), s = l.textContent
      g.save(); g.globalAlpha = a; g.filter = l.style.filter && l.style.filter !== 'none' ? l.style.filter : 'none'
      g.translate(540, y + h / 2 + tyOf(l.style.transform)); const z = scaleOf(l.style.transform); g.scale(z, z)
      if (to) { font(`800 ${parseFloat(l.style.fontSize) || 128}px BVP`, -3); shadow(5, 12, 'rgba(0,0,0,.65)'); g.fillStyle = l.classList.contains('xanh') ? grad(-h / 2, h / 2, [.05, '#fff'], [.5, '#9af0e4'], [.92, '#1fb8b0']) : grad(-h / 2, h / 2, [.05, '#fff'], [.48, '#ffd98a'], [.92, '#f0a02c']) } else if (l.classList.contains('but')) { font('400 92px GV'); shadow(4, 14, 'rgba(0,0,0,.85)'); g.fillStyle = '#fff' } else { font('600 50px BVP'); shadow(3, 14, 'rgba(0,0,0,.75)'); g.fillStyle = '#fff' }
      text(s, 0, -h / 2, h); g.restore()
    }
  }

  function small() {
    const chip = $('chip'), src = $('src'), sub = $('sub').textContent
    if (chip.textContent && shown(chip)) {
      const [ww, h] = sizeOf(chip); g.save(); g.globalAlpha = op(chip); panel(540 - ww / 2, 112, ww, h, Math.min(30, h / 2), 1.5, 'rgba(255,255,255,.35)', 'rgba(6,20,30,.55)')
      font('600 27px BVP'); g.fillStyle = '#fff'; text(chip.textContent, 540, 112, h); g.restore()
    }
    if (sub) {
      font('800 46px BVP'); g.fillStyle = '#fff'; const ls = balance(sub, 960)
      const all = (x) => ls.forEach((l, i) => text(l, x, 1470 + i * 60, 60))
      // chỉ lấy bóng: vẽ chữ ngoài khung rồi đẩy bóng vào
      g.shadowOffsetX = 3000; shadow(3, 6, 'rgba(0,0,0,.9)'); all(540 - 3000); shadow(0, 10, 'rgba(0,0,0,.9)'); all(540 - 3000)
      g.shadowOffsetX = 0; shadow(); all(540)
    }
    if (src.textContent) { font('600 17px BVP'); g.fillStyle = 'rgba(255,255,255,.62)'; const ls = balance(src.textContent, 980); ls.forEach((l, i) => text(l, 540, 1886 - (ls.length - i) * 22, 22)) }
  }

  const gl = $('gl'), bloom = $('bloom')
  /** Vẽ khung hiện tại, trả canvas 1080x1920. */
  return () => {
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.filter = 'none'; g.textAlign = 'center'; shadow()
    g.fillStyle = '#061019'; g.fillRect(0, 0, 1080, 1920)
    const z = scaleOf(gl.style.transform), f = gl.style.filter || 'none'
    g.save(); g.filter = f; g.translate(540, 960); g.scale(z, z); g.drawImage(gl, -540, -960); g.restore()
    g.save(); g.filter = f; g.globalCompositeOperation = 'screen'; g.drawImage(bloom, 0, 0, 1080, 1920); g.restore()
    g.drawImage(vig, 0, 0)
    g.globalAlpha = op($('shade')); g.fillStyle = shade; g.fillRect(0, 0, 1080, 1920); g.globalAlpha = 1
    for (const [id, draw] of [['pins', pin], ['cards', card], ['photos', photo], ['heads', head]]) for (const d of $(id).children) if (shown(d)) draw(d)
    small()
    return cv
  }
}
