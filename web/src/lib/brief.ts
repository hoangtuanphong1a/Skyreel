import type { Project, TextItem, VideoCategory } from '../api/types'

/** Đọc mô tả bằng quy tắc (chưa có AI): tách số liệu, tên chủ đề và gợi ý kiểu video theo loại video. */

export interface BriefStat { value: string; label: string; kind: 'stat' | 'price' }
/** subject: phần trước dấu hai chấm, dùng làm tên dự án (tên sản phẩm, tên quán). */
export interface Brief { stats: BriefStat[]; templateId: string | null; place: string | null; subject: string | null }

const UNIT = '(phút|giờ|km|m²|m2|ha|căn hộ|căn|tầng|tỷ|triệu|nghìn|đồng|k|đ|block|tháp|mAh|GB|TB|inch|%|sao|món|phòng)'
const PRICE_UNITS = ['tỷ', 'triệu', 'nghìn', 'đồng', 'k', 'đ']
const NUM = '(\\d+(?:[.,]\\d+)*)'

function cleanLabel(s: string): string {
  return s.trim().replace(/\s+/g, ' ')
}

export function parseBrief(text: string, category: VideoCategory = 'bds'): Brief {
  const stats: BriefStat[] = []
  const parts = text.split(/,(?!\d)|;|\n|\.\s/).map((s) => s.trim()).filter(Boolean)
  const re = new RegExp(`(từ\\s+)?${NUM}\\s*${UNIT}(?![a-zà-ỹ])(.*)`, 'i')
  for (const part of parts) {
    const m = part.match(re)
    if (!m) continue
    const [, from, num, unitRaw, rest] = m
    const unit = unitRaw.toLowerCase().replace('m2', 'm²')
    const isPrice = PRICE_UNITS.includes(unit)
    const sep = unit === 'k' || unit === '%' ? '' : ' '
    const value = (from ? 'Từ ' : '') + num + sep + (isPrice ? unit : unit === 'mah' ? 'mAh' : unit.toUpperCase())
    let label = cleanLabel(rest ?? '')
    if (!label) {
      const before = part.slice(0, m.index).trim()
      label = before || (isPrice ? 'giá tham khảo' : '')
    }
    stats.push({ value: value.trim(), label: label.slice(0, 40), kind: isPrice ? 'price' : 'stat' })
    if (stats.length >= 4) break
  }
  const t = text.toLowerCase()
  const colon = text.indexOf(':')
  const subject = colon > 0 && colon <= 60 ? text.slice(0, colon).trim() : null
  const pm = text.match(/(?:ở|tại)\s+([^,:.;\n]+)/i)
  const place = pm ? pm[1].trim() : null
  if (category === 'review') return { stats, templateId: t.trim() ? 'review-san-pham' : null, place: null, subject }
  if (category === 'place') return { stats, templateId: t.trim() ? 'review-dia-diem' : null, place, subject }
  const templateId =
    /tiến độ|xây dựng|công trường/.test(t) ? 'tien-do'
    : /đất nền|lô đất|thổ cư|sổ đỏ/.test(t) ? 'dat-nen'
    : /mặt bằng|phòng ngủ|căn mẫu|nội thất/.test(t) ? 'mat-bang'
    : /sân bay|cao tốc|metro|ga |trung tâm|quận \d|phút tới|phút ra|phút đến/.test(t) ? 'duong-toi'
    : /trường|chợ|bệnh viện|công viên|tiện ích|siêu thị/.test(t) ? 'tien-ich'
    : stats.length || t.trim() ? 've-tinh-can-ho' : null
  return { stats, templateId, place, subject }
}


/** Thay thẻ số liệu của mẫu bằng số liệu đọc từ mô tả. Thẻ số liệu nằm ở chương Trên cao, thẻ giá ở chương Vào nhà. */
export function applyBrief(p: Project, brief: Brief): Project {
  if (!brief.stats.length) return p
  const skyEnd = p.landing?.t ?? Math.max(1, p.scenes.reduce((m, s) => Math.max(m, s.start + s.duration), 0) - 3)
  const end = p.scenes.reduce((m, s) => Math.max(m, s.start + s.duration), 0)
  const stats = brief.stats.filter((s) => s.kind === 'stat')
  const prices = brief.stats.filter((s) => s.kind === 'price')
  const slot = stats.length ? Math.max(1.2, (skyEnd - 1) / stats.length) : 0
  const made: TextItem[] = [
    ...stats.map((s, i): TextItem => ({
      id: `tx_brief_${i}`, kind: 'stat', text: s.value, sub: s.label || undefined,
      start: Math.round((0.8 + i * slot) * 10) / 10, duration: Math.round(Math.min(slot, 2.6) * 10) / 10,
      anchor: { type: 'screen', x: 0.5, y: i % 2 ? 0.26 : 0.74 }, color: '#00b4d8', style: 'tilt', enter: 'slide',
    })),
    ...prices.map((s, i): TextItem => ({
      id: `tx_brief_p${i}`, kind: 'price', text: s.value, sub: s.label || undefined,
      ...(p.landing
        ? { start: Math.round((skyEnd + 0.5) * 10) / 10, duration: Math.max(1.5, Math.round((end - skyEnd - 0.8) * 10) / 10) }
        : { start: Math.max(0, Math.round((end - 3) * 10) / 10), duration: Math.min(3, end) }),
      anchor: { type: 'screen', x: 0.5, y: 0.8 }, color: '#caf0f8', style: 'tilt', enter: 'slide',
    })),
  ]
  return { ...p, texts: [...p.texts.filter((t) => t.kind !== 'stat' && t.kind !== 'price'), ...made] }
}
