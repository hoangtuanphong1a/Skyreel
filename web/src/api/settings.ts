import { api } from './http'

export interface SiteSettings {
  siteName: string
  phone: string | null
  zaloUrl: string | null
  /** ảnh QR chính thức tải từ app Zalo (data URL), admin đặt trong trang quản trị */
  zaloQrImage: string | null
}

const EMPTY: SiteSettings = { siteName: 'SkyReel', phone: null, zaloUrl: null, zaloQrImage: null }

let cache: Promise<SiteSettings> | null = null

/** Cấu hình công khai. Lỗi mạng thì trả bản rỗng để trang vẫn hiện. */
export function getSettings(): Promise<SiteSettings> {
  cache ??= api<SiteSettings>('/website-settings').then((s) => ({ ...EMPTY, ...s })).catch(() => { cache = null; return EMPTY })
  return cache
}

/** Bỏ bản nhớ tạm: lần gọi getSettings sau sẽ hỏi lại server (vd sau khi admin lưu). */
export function refreshSettings() { cache = null }

/** Số điện thoại hoặc link → link zalo.me. Số bắt đầu bằng 0 đổi sang 84. */
export function zaloLink(v: string | null | undefined): string {
  const s = String(v ?? '').trim()
  if (!s) return ''
  if (/^https?:\/\//i.test(s)) return s
  if (/zalo\.me/i.test(s)) return 'https://' + s.replace(/^\/+/, '')
  let d = s.replace(/\D/g, '')
  if (!d) return ''
  if (d.startsWith('0')) d = '84' + d.slice(1)
  return 'https://zalo.me/' + d
}

/** Link Zalo lấy từ ô Zalo, trống thì dùng số điện thoại. */
export const zaloSource = (s: SiteSettings) => zaloLink(s.zaloUrl || s.phone)
