import type { Aspect } from '../api/types'

export interface AspectInfo { value: Aspect; w: number; h: number; name: string; where: string }

/** Định dạng khung hình hỗ trợ, theo nơi đăng phổ biến. */
export const ASPECTS: AspectInfo[] = [
  { value: '9:16', w: 9, h: 16, name: 'Dọc', where: 'TikTok, Reels, Shorts' },
  { value: '4:5', w: 4, h: 5, name: 'Dọc vừa', where: 'Bài đăng Facebook, Instagram' },
  { value: '1:1', w: 1, h: 1, name: 'Vuông', where: 'Zalo, Instagram, quảng cáo' },
  { value: '16:9', w: 16, h: 9, name: 'Ngang', where: 'YouTube, website, màn hình' },
]

export function aspectInfo(a: Aspect): AspectInfo {
  return ASPECTS.find((x) => x.value === a) ?? ASPECTS[0]
}

/** rộng / cao */
export const ratioOf = (a: Aspect) => { const { w, h } = aspectInfo(a); return w / h }
/** Cỡ khung ở 1080p, khớp EDIT_SIZES trên máy chủ. */
export const frameSize = (a: Aspect): [number, number] => { const { w, h } = aspectInfo(a), k = 1080 / Math.min(w, h); return [Math.round(w * k), Math.round(h * k)] }

/** Kích thước lớn nhất vừa hộp maxW x maxH, giữ tỉ lệ. */
export function fitAspect(a: Aspect, maxW: number, maxH: number): { width: number; height: number } {
  const { w, h } = aspectInfo(a)
  const s = Math.min(maxW / w, maxH / h)
  return { width: Math.round(w * s), height: Math.round(h * s) }
}
