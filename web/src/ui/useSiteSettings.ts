import { useEffect, useState } from 'react'
import { getSettings, refreshSettings, type SiteSettings } from '../api/settings'

/**
 * Cấu hình công khai (số Zalo, QR...). Lấy lại mỗi khi tab được mở lại, để trang đăng nhập
 * đang mở sẵn thấy ngay số/QR admin vừa lưu ở tab khác mà không cần tải lại trang.
 */
export function useSiteSettings(): SiteSettings | null {
  const [s, setS] = useState<SiteSettings | null>(null)
  useEffect(() => {
    let alive = true
    const load = () => getSettings().then((v) => { if (alive) setS(v) })
    const onVisible = () => { if (document.visibilityState === 'visible') { refreshSettings(); load() } }
    load()
    document.addEventListener('visibilitychange', onVisible)
    return () => { alive = false; document.removeEventListener('visibilitychange', onVisible) }
  }, [])
  return s
}
