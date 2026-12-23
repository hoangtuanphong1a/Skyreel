import { AirplaneLanding, ImageSquare, MapTrifold } from '@phosphor-icons/react'
import { useEffect, useState } from 'react'
import type { ProjectBody } from '../api/types'
import { cx } from '../lib/format'
import { useT } from '../i18n'

/** Dải kịch bản: cảnh bản đồ, điểm hạ cánh, cảnh ảnh, tỉ lệ theo thời lượng. */
export function StoryStrip({ body, files, maxSeconds }: { body: ProjectBody; files: File[]; maxSeconds: number }) {
  const { t, tc, num } = useT()
  const total = body.scenes.reduce((m, s) => Math.max(m, s.start + s.duration), 0)
  const [urls, setUrls] = useState<string[]>([])
  useEffect(() => {
    const list = files.map((f) => URL.createObjectURL(f))
    setUrls(list)
    return () => list.forEach((u) => URL.revokeObjectURL(u))
  }, [files])
  const over = total > maxSeconds + 1e-6
  let photo = 0

  return (
    <div aria-label={t('strip.aria')} className="px-5 pb-3">
      <div className="relative flex h-9 gap-[2px] overflow-hidden rounded-ctl">
        {body.scenes.map((s) => {
          const url = s.kind === 'photo' ? urls[photo++] : undefined
          return (
            <div key={s.id} style={{ flexGrow: s.duration }} title={`${tc(s.label)}, ${s.duration}s`}
              className={cx('relative flex min-w-0 basis-0 items-center gap-1 overflow-hidden px-2 text-[11px] font-medium', s.kind === 'map' ? 'bg-blue/75 text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.15)]' : 'bg-sky/12 text-sky shadow-[inset_0_0_0_1px_rgb(144_224_239/0.22)]')}>
              {url && <img src={url} alt="" className="absolute inset-0 h-full w-full object-cover" />}
              <span className={cx('relative flex min-w-0 items-center gap-1', url && 'rounded bg-navy/70 px-1 text-white')}>
                {s.kind === 'map' ? <MapTrifold size={12} className="shrink-0" /> : <ImageSquare size={12} className="shrink-0" />}
                <span className="truncate">{tc(s.label)}</span>
              </span>
            </div>
          )
        })}
        {body.landing && (
          <span className="absolute inset-y-0 w-[2px] bg-cyan" style={{ left: `${(body.landing.t / total) * 100}%` }} />
        )}
      </div>
      <div className="relative mt-1 flex h-4 items-center justify-between text-[11px] text-fg-3">
        <span>{body.scenes.some((x) => x.kind === 'map') ? t('strip.aerial') : t('strip.nPhotos', { n: body.scenes.length })}</span>
        {body.landing && (
          <span className="absolute flex -translate-x-1/2 items-center gap-1 whitespace-nowrap font-medium text-fg-2" style={{ left: `${(body.landing.t / total) * 100}%` }}>
            <AirplaneLanding size={12} /> {t('strip.landing')}
          </span>
        )}
        <span className={cx('num', over && 'text-danger')}>{t('common.seconds', { n: num(total, 1) })}{over ? t('strip.over', { n: maxSeconds }) : ''}</span>
      </div>
    </div>
  )
}
