import type { FontId, PhotoScene, TextItem } from '../../api/types'
import { getAsset } from '../../api/assets'
import { boxOf } from '../preview/visual'

/** Vẽ thẻ chữ và nhãn dán. Khung xem thử (preview/TextCard.tsx) và bản xuất dùng chung hàm này nên luôn giống nhau. */
export interface CardPng { blob: Blob; x: number; y: number; rise: number }
const LIGHT = '#f7fbfd', DARK = '#05070b', MIST = '#caf0f8'
/** weights: dòng chính, dòng phụ */
const FONTS: Record<FontId, { family: string; weights: [number, number]; scale: number }> = {
  sans: { family: '"Be Vietnam Pro"', weights: [700, 400], scale: 1 },
  serif: { family: '"Playfair Display"', weights: [700, 500], scale: 1.05 },
  script: { family: '"Great Vibes"', weights: [400, 400], scale: 1.35 },
  mono: { family: '"JetBrains Mono"', weights: [700, 400], scale: 0.92 },
}
const EMOJI = '"Segoe UI Emoji", "Apple Color Emoji", "Noto Color Emoji", sans-serif'

/** Tải phông trước khi vẽ: canvas thiếu phông sẽ lặng lẽ vẽ bằng phông khác. */
export async function loadFont(text: string, id: FontId = 'sans') {
  const { family, weights } = FONTS[id], fonts = [...new Set(id === 'sans' ? [...weights, 600] : weights)].map((w) => `${w} 40px ${family}`)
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
/** Hình đã vẽ: thẻ rộng w, cao h, nằm giữa một canvas lớn hơn để chừa chỗ cho bóng và góc xoay. */
export interface Drawn { canvas: HTMLCanvasElement; w: number; h: number; angle: number }

export const hasPlate = (item: TextItem) => item.kind !== 'title' && item.kind !== 'sticker' && item.style !== 'bare'
const isPin = (item: TextItem) => item.style === 'pin' && item.kind !== 'title' && item.kind !== 'sticker'

/** Phông (hoặc ảnh nhãn dán) phải có trước khi gọi drawCard. */
export async function prepareCard(item: TextItem, text: string, sub?: string): Promise<ImageBitmap | undefined> {
  if (item.kind !== 'sticker') { await loadFont(text + (sub ?? ''), item.font); return }
  const a = item.assetId ? await getAsset(item.assetId) : undefined
  return a && createImageBitmap(a.blob)
}

export function drawCard(item: TextItem, text: string, sub: string | undefined, W: number, H: number, image?: ImageBitmap): Drawn | null {
  const cv = document.createElement('canvas'), g = cv.getContext('2d')
  if (!g) return null
  const u = H / 100, k = item.size ?? 1, turn = item.rotate ?? 0
  const open = (w: number, h: number, deg: number) => {
    const r = (deg * Math.PI) / 180, c = Math.abs(Math.cos(r)), s = Math.abs(Math.sin(r)), pad = 5 * u * Math.max(1, k)
    cv.width = Math.ceil(w * c + h * s + pad * 2); cv.height = Math.ceil(w * s + h * c + pad * 2)
    g.translate(cv.width / 2, cv.height / 2); g.rotate(r); g.translate(-w / 2, -h / 2)
    return { canvas: cv, w, h, angle: deg }
  }
  const shadow = (color: string, y: number, blur: number) => { g.shadowColor = color; g.shadowOffsetY = y; g.shadowBlur = blur }

  if (item.kind === 'sticker') {
    const side = (image ? 22 : 11) * u * k, r = image ? side / Math.max(image.width, image.height) : 1
    const out = open(image ? image.width * r : side * 1.25, image ? image.height * r : side * 1.25, turn)
    shadow('rgb(0 0 0 / 0.35)', 0.5 * u, 1.5 * u)
    if (image) g.drawImage(image, 0, 0, out.w, out.h)
    else { g.font = `${side}px ${EMOJI}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, out.w / 2, out.h / 2 + side * 0.06) }
    return out
  }

  const title = item.kind === 'title', plate = hasPlate(item), pin = isPin(item), strip = plate && item.style === 'strip'
  const font = FONTS[item.font ?? 'sans'], z = k * font.scale
  const ink = item.ink ?? (plate && !strip ? inkFor(item.color) : LIGHT)
  const setFont = (l: Line) => { g.font = `${l.weight} ${l.size}px ${font.family}`; g.letterSpacing = `${l.track}px` }
  const wide = (l: Line) => { setFont(l); return g.measureText(l.text).width }
  const line = (t: string, size: number, weight: number, lh: number, p: Partial<Line> = {}): Line => ({ text: t, size: size * u * z, weight, lh: lh * size * u * z, gap: 0, color: ink, alpha: 1, track: 0, ...p })
  const cut = (l: Line, max: number) => wrap(l.text, max, (s) => wide({ ...l, text: s })).map((s, i) => ({ ...l, text: s, gap: i ? 0 : l.gap }))
  const [bold, thin] = font.weights, max = (title ? 0.84 : 0.88) * W

  const lines: Line[] = title
    ? [...(sub ? cut(line(sub.toUpperCase(), 2, item.font && item.font !== 'sans' ? thin : 600, 1.5, { color: item.ink ?? MIST, track: 0.28 * u * k }), max) : []), ...cut(line(text, 4.6, bold, 1.1), max)]
    : [...cut(line(text, plate ? 3.6 : 4, bold, 1.05), max), ...(sub ? cut(line(sub, plate ? 1.7 : 1.8, thin, 1.5, { gap: 0.6 * u * k, alpha: plate ? 0.8 : 1 }), max) : [])]
  const px = plate ? 2 * u * k : 0, py = plate ? 1.2 * u * k : 0
  const w = (title ? max : Math.max(...lines.map(wide))) + px * 2, bodyH = lines.reduce((s, l) => s + l.lh + l.gap, 0) + py * 2
  const out = open(w, bodyH + (pin ? 5.4 * u : 0), turn + (plate && item.style === 'tilt' ? -3 : 0))

  if (plate) {
    if (!strip) shadow('rgb(0 0 0 / 0.35)', u, 3 * u)
    g.fillStyle = strip ? 'rgb(5 7 11 / 0.72)' : item.color
    g.beginPath(); g.roundRect(0, 0, w, bodyH, (strip ? 0.6 : 1.2) * u * k); g.fill()
    shadow('transparent', 0, 0)
  }
  const soft = () => { if (!plate) shadow(`rgb(0 0 0 / ${title ? 0.65 : 0.7})`, 0.35 * u, (title ? 2 : 1.7) * u) }
  const left = plate && lines.length > 1
  g.textAlign = left ? 'left' : 'center'; g.textBaseline = 'alphabetic'; g.lineJoin = 'round'
  let y = py
  for (const l of lines) {
    setFont(l); y += l.gap
    const m = g.measureText(l.text), up = m.fontBoundingBoxAscent, down = m.fontBoundingBoxDescent, x = left ? px : w / 2, base = y + (l.lh - up - down) / 2 + up
    g.globalAlpha = l.alpha
    soft()
    if (item.outline) {
      g.strokeStyle = inkFor(l.color) === LIGHT ? LIGHT : DARK; g.lineWidth = l.size * 0.16
      g.strokeText(l.text, x, base)
      shadow('transparent', 0, 0)
    }
    g.fillStyle = l.color
    g.fillText(l.text, x, base)
    y += l.lh
  }
  g.globalAlpha = 1
  if (pin) {
    g.fillStyle = g.strokeStyle = LIGHT; g.lineWidth = Math.max(1, 0.17 * u)
    g.fillRect(w / 2 - g.lineWidth / 2, bodyH, g.lineWidth, 4 * u)
    g.beginPath(); g.arc(w / 2, bodyH + 4.7 * u, 0.7 * u - g.lineWidth / 2, 0, Math.PI * 2); g.stroke()
  }
  return out
}

/** Ghim gắn toạ độ thì mũi ghim chạm điểm, còn lại canh giữa thẻ vào điểm. */
export const standsOn = (item: TextItem) => isPin(item) && item.anchor.type === 'geo'

export async function cardPng(item: TextItem, text: string, sub: string | undefined, W: number, H: number): Promise<CardPng> {
  const image = await prepareCard(item, text, sub), d = drawCard(item, text, sub, W, H, image)
  image?.close()
  if (!d) throw new Error('png')
  // cảnh video và ảnh không có bản đồ: thẻ gắn toạ độ rơi về giữa phía dưới, giống lúc xem thử
  const [cx, cy] = item.anchor.type === 'screen' ? [item.anchor.x * W, item.anchor.y * H] : [0.5 * W, 0.72 * H]
  const mid = standsOn(item) ? cy - d.h / 2 : cy
  return { blob: await toPng(d.canvas), x: Math.round(cx - d.canvas.width / 2), y: Math.round(mid - d.canvas.height / 2), rise: item.enter === 'slide' ? 0.4 * d.h : 0 }
}

const toPng = (cv: HTMLCanvasElement) => new Promise<Blob>((ok, fail) => cv.toBlob((b) => (b ? ok(b) : fail(new Error('png'))), 'image/png'))

/** Logo góc trên trái cho gói có đóng dấu. */
export async function markPng(W: number, H: number): Promise<CardPng> {
  await loadFont('SkyReel')
  const u = Math.min(W, H) / 100, cv = document.createElement('canvas'), g = cv.getContext('2d')!
  cv.width = Math.round(26 * u); cv.height = Math.round(8 * u)
  g.font = `700 ${4 * u}px ${FONTS.sans.family}`; g.textBaseline = 'middle'
  g.shadowColor = 'rgb(0 0 0 / 0.6)'; g.shadowBlur = u; g.fillStyle = 'rgb(247 251 253 / 0.85)'
  g.fillText('SkyReel', 2 * u, 4 * u)
  return { blob: await toPng(cv), x: Math.round(2 * u), y: Math.round(2 * u), rise: 0 }
}

/**
 * Ảnh dự án thu về vừa cỡ cần dùng (đã xoay đúng chiều), cắt giữa theo tỉ lệ khung như object-cover.
 * Có scene thì đặt hình và nền theo khung của cảnh đó, giống PhotoStage lúc xem thử.
 */
export async function photoJpg(src: Blob, W: number, H: number, scene?: PhotoScene): Promise<Blob> {
  const bmp = await createImageBitmap(src), cv = document.createElement('canvas'), g = cv.getContext('2d')!
  const k = Math.max(W / bmp.width, H / bmp.height), big = scene ? 1.5 : Math.min(1.5, Math.max(1, 1 / k))
  const w = (cv.width = Math.round(W * big)), h = (cv.height = Math.round(H * big))
  const cover = (c: CanvasRenderingContext2D, cw: number, ch: number) => {
    const z = Math.max(cw / bmp.width, ch / bmp.height)
    c.drawImage(bmp, (cw - bmp.width * z) / 2, (ch - bmp.height * z) / 2, bmp.width * z, bmp.height * z)
  }
  if (!scene) cover(g, w, h)
  else {
    g.imageSmoothingQuality = 'high'
    g.fillStyle = scene.backdrop === 'white' ? '#fff' : '#000'; g.fillRect(0, 0, w, h)
    if (scene.backdrop === 'blur') {
      const s = document.createElement('canvas'), c = s.getContext('2d')!
      s.width = Math.round(W / 16); s.height = Math.round(H / 16)
      c.filter = 'blur(3px)'; cover(c, s.width, s.height)
      g.drawImage(s, -0.06 * w, -0.06 * h, 1.12 * w, 1.12 * h) // mép ảnh mờ bị trong, đẩy ra ngoài khung
    }
    const b = boxOf(scene, bmp.width, bmp.height, W / H)
    g.translate((0.5 + b.x) * w, (0.5 + b.y) * h); g.rotate((b.rotate * Math.PI) / 180); g.scale(b.flipH ? -1 : 1, b.flipV ? -1 : 1)
    g.drawImage(bmp, (-b.w * w) / 2, (-b.h * h) / 2, b.w * w, b.h * h)
  }
  bmp.close()
  return new Promise((ok, fail) => cv.toBlob((b) => (b ? ok(b) : fail(new Error('jpg'))), 'image/jpeg', 0.92))
}
