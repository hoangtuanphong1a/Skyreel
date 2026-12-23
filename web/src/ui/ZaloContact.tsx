import { ChatCircleDots } from '@phosphor-icons/react'
import qrcode from 'qrcode-generator'
import { useEffect, useMemo, useState } from 'react'
import { getSettings, zaloSource, type SiteSettings } from '../api/settings'
import { useT } from '../i18n'
import { cx } from '../lib/format'
import { Skeleton } from './Skeleton'

/** Vẽ QR thành path SVG (không dùng canvas: tiện ích chống theo dõi có thể làm méo canvas). */
function QrSvg({ text, label, className }: { text: string; label: string; className?: string }) {
  const { d, size } = useMemo(() => {
    const q = qrcode(0, 'M')
    q.addData(text)
    q.make()
    const n = q.getModuleCount()
    const quiet = 4
    let path = ''
    for (let r = 0; r < n; r++) for (let k = 0; k < n; k++) if (q.isDark(r, k)) path += `M${k + quiet} ${r + quiet}h1v1h-1z`
    return { d: path, size: n + quiet * 2 }
  }, [text])
  return (
    <svg viewBox={`0 0 ${size} ${size}`} role="img" aria-label={label} shapeRendering="crispEdges" className={className}>
      <rect width={size} height={size} fill="#fff" />
      <path d={d} fill="#03045e" />
    </svg>
  )
}

/** Khối liên hệ Zalo để được cấp tài khoản. Không có tự đăng ký. */
/** qrClassName: đổi cỡ ô QR (vd trang đăng nhập cho QR co giãn theo cột). */
export function ZaloContact({ className, compact, qrClassName }: { className?: string; compact?: boolean; qrClassName?: string }) {
  const { t } = useT()
  const [s, setS] = useState<SiteSettings | null>(null)
  useEffect(() => {
    let alive = true
    getSettings().then((v) => { if (alive) setS(v) })
    return () => { alive = false }
  }, [])
  const link = s ? zaloSource(s) : ''
  const qrBox = cx('shrink-0 rounded-ctl bg-white p-2', qrClassName ?? (compact ? 'h-36 w-36' : 'h-48 w-48'))
  return (
    <div className={cx('flex flex-col items-center text-center', className)}>
      {!s ? (
        <Skeleton className={qrBox} />
      ) : s.zaloQrImage ? (
        <img src={s.zaloQrImage} alt={t('zalo.qrAlt')} className={cx(qrBox, 'object-contain')} />
      ) : link ? (
        <div className={qrBox}><QrSvg text={link} label={t('zalo.qrAlt')} className="h-full w-full" /></div>
      ) : (
        <div className={cx(qrBox, 'flex items-center justify-center bg-surface-2 text-xs text-fg-3')}>{t('zalo.noQr')}</div>
      )}
      {link && (
        <a href={link} target="_blank" rel="noopener noreferrer" className="mt-4 inline-flex h-10 items-center gap-2 rounded-full bg-cyan px-5 text-sm font-semibold text-navy hover:bg-sky">
          <ChatCircleDots size={18} weight="fill" />
          {s?.phone ? t('zalo.openPhone', { phone: s.phone }) : t('zalo.open')}
        </a>
      )}
    </div>
  )
}
