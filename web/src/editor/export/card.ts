import type { TextItem } from '../../api/types'

/**
 * Vẽ một thẻ chữ thành PNG trong suốt cho bản xuất, theo đúng kích thước của <Card> trong preview/Stage.tsx:
 * 1cqh ở đó = 1% chiều cao khung. Sửa kiểu thẻ ở một bên thì phải sửa bên kia.
 */
export interface CardPng { blob: Blob; x: number; y: number; rise: number }
const FAMILY = '"Be Vietnam Pro"', LIGHT = '#f7fbfd', MIST = '#caf0f8'

/** Tải phông trước khi vẽ: canvas thiếu phông sẽ lặng lẽ vẽ bằng phông khác. */
export async function loadFont(text: string) {
  const fonts = [400, 600, 700].map((w) => `${w} 40px ${FAMILY}`)
  await Promise.all(fonts.map((f) => document.fonts.load(f, text || 'A')))
  if (!fonts.every((f) => document.fonts.check(f, text || 'A'))) throw new Error('font')
}

export function wrap(text: string, max: number, width: (s: string) => number): string[] {
  const out: string[] = []
  let cur = ''
  for (const w of text.split(/\s+/).filter(Boolean)) {
    const next = cur ? `${cur} ${w}` : w
    if (cur && width(next) > max) { out.push(cur); cur = w } else cur = next
  }
  return [...out, cur]
}

/** Chữ tối hay sáng tuỳ màu nền thẻ. */
export function inkFor(hex: string): string {
  const n = parseInt(hex.replace('#', '').padEnd(6, '0').slice(0, 6), 16)
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => {
    const c = v / 255
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.45 ? '#03045e' : '#f7fbfd'
}

interface Line { text: string; size: number; weight: number; lh: number; gap: number; color: string; alpha: number; track: number }

export async function cardPng(item: TextItem, text: string, sub: string | undefined, W: number, H: number): Promise<CardPng> {
  await loadFont(text + (sub ?? ''))
  const u = H / 100, cv = document.createElement('canvas'), g = cv.getContext('2d')!
  const title = item.kind === 'title', plate = !title && item.style !== 'bare', ink = plate ? inkFor(item.color) : LIGHT
  const font = (l: Line) => { g.font = `${l.weight} ${l.size}px ${FAMILY}`; g.letterSpacing = `${l.track}px` }
  const wide = (l: Line) => { font(l); return g.measureText(l.text).width }
  const line = (t: string, size: number, weight: number, lh: number, p: Partial<Line> = {}): Line => ({ text: t, size: size * u, weight, lh: lh * size * u, gap: 0, color: ink, alpha: 1, track: 0, ...p })

  let lines: Line[]
  if (title) {
    const cut = (l: Line) => wrap(l.text, 0.84 * W, (s) => wide({ ...l, text: s })).map((s) => ({ ...l, text: s }))
    lines = [...(sub ? cut(line(sub.toUpperCase(), 2, 600, 1.5, { color: MIST, track: 0.28 * u })) : []), ...cut(line(text, 4.6, 700, 1.1))]
  } else {
    lines = [line(text, plate ? 3.6 : 4, 700, 1), ...(sub ? [line(sub, plate ? 1.7 : 1.8, 400, 1.5, { gap: 0.6 * u, alpha: plate ? 0.8 : 1 })] : [])]
  }
  const px = plate ? 2 * u : 0, py = plate ? 1.2 * u : 0
  const w = (title ? 0.84 * W : Math.max(...lines.map(wide))) + px * 2, bodyH = lines.reduce((s, l) => s + l.lh + l.gap, 0) + py * 2
  const pin = item.style === 'pin' && !title, tail = pin ? 5.4 * u : 0, h = bodyH + tail
  // chừa chỗ cho bóng đổ và góc nghiêng
  const tilt = plate && !pin ? (-3 * Math.PI) / 180 : 0, pad = Math.ceil(5 * u + Math.abs(Math.sin(tilt)) * w)
  cv.width = Math.ceil(w + pad * 2); cv.height = Math.ceil(h + pad * 2)
  const shadow = (color: string, y: number, blur: number) => { g.shadowColor = color; g.shadowOffsetY = y; g.shadowBlur = blur }

  g.translate(cv.width / 2, cv.height / 2); g.rotate(tilt); g.translate(-w / 2, -h / 2)
  if (plate) {
    shadow('rgb(0 0 0 / 0.35)', u, 3 * u)
    g.fillStyle = item.color
    g.beginPath(); g.roundRect(0, 0, w, bodyH, 1.2 * u); g.fill()
    shadow('transparent', 0, 0)
  } else shadow(`rgb(0 0 0 / ${title ? 0.65 : 0.7})`, 0.35 * u, (title ? 2 : 1.7) * u)
  g.textAlign = plate ? 'left' : 'center'; g.textBaseline = 'alphabetic'
  let y = py
  for (const l of lines) {
    font(l); y += l.gap
    const m = g.measureText(l.text), up = m.fontBoundingBoxAscent, down = m.fontBoundingBoxDescent
    g.fillStyle = l.color; g.globalAlpha = l.alpha
    g.fillText(l.text, plate ? px : w / 2, y + (l.lh - up - down) / 2 + up)
    y += l.lh
  }
  g.globalAlpha = 1
  if (pin) {
    g.fillStyle = g.strokeStyle = LIGHT; g.lineWidth = Math.max(1, 0.17 * u)
    g.fillRect(w / 2 - g.lineWidth / 2, bodyH, g.lineWidth, 4 * u)
    g.beginPath(); g.arc(w / 2, bodyH + 4.7 * u, 0.7 * u - g.lineWidth / 2, 0, Math.PI * 2); g.stroke()
  }

  const geo = item.anchor.type === 'geo'
  // cảnh video và ảnh không có bản đồ: thẻ gắn toạ độ rơi về giữa phía dưới, giống lúc xem thử
  const [cx, cy] = item.anchor.type === 'screen' ? [item.anchor.x * W, item.anchor.y * H] : [0.5 * W, 0.72 * H]
  const top = pin && geo ? cy - h : cy - h / 2
  return { blob: await toPng(cv), x: Math.round(cx - cv.width / 2), y: Math.round(top - (cv.height - h) / 2), rise: item.enter === 'slide' ? 0.4 * h : 0 }
}

const toPng = (cv: HTMLCanvasElement) => new Promise<Blob>((ok, fail) => cv.toBlob((b) => (b ? ok(b) : fail(new Error('png'))), 'image/png'))

/** Logo góc trên trái cho gói có đóng dấu. */
export async function markPng(W: number, H: number): Promise<CardPng> {
  await loadFont('SkyReel')
  const u = Math.min(W, H) / 100, cv = document.createElement('canvas'), g = cv.getContext('2d')!
  cv.width = Math.round(26 * u); cv.height = Math.round(8 * u)
  g.font = `700 ${4 * u}px ${FAMILY}`; g.textBaseline = 'middle'
  g.shadowColor = 'rgb(0 0 0 / 0.6)'; g.shadowBlur = u; g.fillStyle = 'rgb(247 251 253 / 0.85)'
  g.fillText('SkyReel', 2 * u, 4 * u)
  return { blob: await toPng(cv), x: Math.round(2 * u), y: Math.round(2 * u), rise: 0 }
}

/** Ảnh dự án thu về vừa cỡ cần dùng (đã xoay đúng chiều), cắt giữa theo tỉ lệ khung như object-cover. */
export async function photoJpg(src: Blob, W: number, H: number): Promise<Blob> {
  const bmp = await createImageBitmap(src), cv = document.createElement('canvas')
  const k = Math.max(W / bmp.width, H / bmp.height), big = Math.min(1.5, Math.max(1, 1 / k))
  cv.width = Math.round(W * big); cv.height = Math.round(H * big)
  const w = bmp.width * k * big, h = bmp.height * k * big
  cv.getContext('2d')!.drawImage(bmp, (cv.width - w) / 2, (cv.height - h) / 2, w, h)
  bmp.close()
  return new Promise((ok, fail) => cv.toBlob((b) => (b ? ok(b) : fail(new Error('jpg'))), 'image/jpeg', 0.92))
}
