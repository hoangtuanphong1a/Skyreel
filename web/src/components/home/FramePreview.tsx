import { ImageSquare, MapTrifold, AirplaneLanding } from '@phosphor-icons/react'
import { motion, useReducedMotion } from 'motion/react'
import { useEffect, useMemo, useState } from 'react'
import type { Aspect, LngLat, ProjectBody } from '../../api/types'
import { ASPECTS, fitAspect } from '../../lib/aspects'
import type { BriefStat } from '../../lib/brief'
import { esriSnapshot } from '../../lib/esri'
import { cx } from '../../lib/format'

interface Props {
  aspect: Aspect
  onAspect: (a: Aspect) => void
  center: LngLat
  hasPlace: boolean
  title: string
  stats: BriefStat[]
  body: ProjectBody | null
  files: File[]
  maxSeconds: number
  watermark: boolean
}

const BOX_W = 400
const BOX_H = 440

/** Khung video xem thử: đổi tỉ lệ theo định dạng, nền vệ tinh thật, thẻ số liệu lấy từ mô tả. */
export function FramePreview({ aspect, onAspect, center, hasPlace, title, stats, body, files, maxSeconds, watermark }: Props) {
  const reduce = useReducedMotion()
  const size = fitAspect(aspect, BOX_W, BOX_H)
  const bg = useMemo(() => esriSnapshot(center, 0.024, 800, 800), [center])
  const facts = stats.filter((s) => s.kind === 'stat')
  const price = stats.find((s) => s.kind === 'price')
  const landscape = aspect === '16:9'

  return (
    <div className="flex flex-col items-center">
      <div className="flex w-full items-center justify-center" style={{ height: BOX_H }}>
        <motion.div
          aria-label={`Khung xem thử ${aspect}`}
          role="img"
          animate={size}
          initial={false}
          transition={reduce ? { duration: 0 } : { type: 'spring', stiffness: 220, damping: 28 }}
          className="relative overflow-hidden rounded-xl bg-navy shadow-[0_30px_70px_-30px_rgb(3_4_94/0.55)]"
        >
          <img src={bg} alt="" className={cx('absolute inset-0 h-full w-full object-cover transition-[filter,opacity] duration-500', !hasPlace && 'opacity-60 grayscale')} />
          <div className="absolute inset-0 bg-gradient-to-b from-navy/55 via-transparent to-navy/70" />
          <div className="absolute left-1/2 top-1/2 h-[22%] w-[30%] -translate-x-1/2 -translate-y-1/2 rounded-[40%_55%_45%_50%] border-2 border-cyan bg-cyan/20" />

          <p className={cx('absolute inset-x-0 top-0 px-4 pt-4 font-bold leading-tight text-white', landscape ? 'text-lg' : 'text-xl')}>
            {title || 'Tên dự án'}
          </p>

          <div className={cx('absolute inset-x-3 flex gap-2', landscape ? 'top-14 flex-row' : 'top-16 flex-col items-start')}>
            {facts.slice(0, landscape ? 3 : 4).map((s, i) => (
              <motion.div
                key={s.value + s.label}
                initial={reduce ? false : { opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.05 }}
                className={cx('rounded-ctl bg-white/92 px-2.5 py-1.5 text-navy shadow-sm', i % 2 === 1 && !landscape && 'self-end')}
                style={{ transform: `rotate(${i % 2 ? 2 : -2}deg)` }}
              >
                <span className="num block text-[15px] font-bold leading-none text-blue">{s.value}</span>
                <span className="mt-0.5 block max-w-[140px] truncate text-[11px]">{s.label}</span>
              </motion.div>
            ))}
          </div>

          {price && (
            <div className="absolute bottom-4 left-4 rounded-ctl bg-navy/85 px-3 py-1.5 text-sm font-semibold text-mist backdrop-blur">{price.value}</div>
          )}
          {watermark && <span className="absolute bottom-4 right-3 text-[10px] font-semibold text-white/70">SkyReel</span>}
          {!stats.length && (
            <p className="absolute inset-x-6 bottom-16 text-center text-xs leading-relaxed text-white/85">Con số bạn gõ bên trái sẽ hiện thành thẻ ở đây</p>
          )}
        </motion.div>
      </div>

      <div role="radiogroup" aria-label="Định dạng video" className="mt-5 grid w-full grid-cols-4 gap-2">
        {ASPECTS.map((a) => {
          const on = a.value === aspect
          const s = fitAspect(a.value, 26, 26)
          return (
            <button
              key={a.value}
              type="button"
              role="radio"
              aria-checked={on}
              aria-label={`${a.name} ${a.value}, ${a.where}`}
              title={a.where}
              onClick={() => onAspect(a.value)}
              className={cx('flex flex-col items-center gap-1.5 rounded-card border px-1 py-2.5 transition-colors active:scale-[0.98]', on ? 'border-accent bg-accent-soft text-fg' : 'border-line bg-surface text-fg-2 hover:border-line-strong hover:text-fg')}
            >
              <span className="flex h-7 items-center justify-center">
                <span className={cx('rounded-[3px] border-2', on ? 'border-accent' : 'border-fg-3')} style={{ width: s.width, height: s.height }} />
              </span>
              <span className="num text-[13px] font-semibold">{a.value}</span>
              <span className="text-[11px] leading-none text-fg-3">{a.name}</span>
            </button>
          )
        })}
      </div>
      <p className="mt-2 text-center text-xs text-fg-3">{ASPECTS.find((a) => a.value === aspect)?.where}</p>

      {body && <Storyboard body={body} files={files} maxSeconds={maxSeconds} />}
    </div>
  )
}

function Storyboard({ body, files, maxSeconds }: { body: ProjectBody; files: File[]; maxSeconds: number }) {
  const total = body.scenes.reduce((m, s) => Math.max(m, s.start + s.duration), 0)
  const [urls, setUrls] = useState<string[]>([])
  useEffect(() => {
    const list = files.map((f) => URL.createObjectURL(f))
    setUrls(list)
    return () => list.forEach((u) => URL.revokeObjectURL(u))
  }, [files])
  let photoIdx = 0
  const over = total > maxSeconds + 1e-6

  return (
    <div className="mt-6 w-full">
      <div className="flex items-baseline justify-between text-xs">
        <span className="font-semibold text-fg">Kịch bản dựng sẵn</span>
        <span className={cx('num', over ? 'text-danger' : 'text-fg-3')}>{total.toFixed(1).replace('.', ',')} giây</span>
      </div>
      <div className="mt-2 flex h-14 w-full gap-[3px] overflow-hidden rounded-ctl">
        {body.scenes.map((s) => {
          const url = s.kind === 'photo' ? urls[photoIdx++] : undefined
          return (
            <div key={s.id} style={{ flexGrow: s.duration }} className={cx('relative flex min-w-0 basis-0 items-end overflow-hidden p-1.5', s.kind === 'map' ? 'bg-blue text-white' : 'bg-mist text-navy')}>
              {url && <img src={url} alt="" className="absolute inset-0 h-full w-full object-cover" />}
              <span className={cx('relative flex items-center gap-1 truncate text-[11px] font-medium', url && 'rounded bg-navy/70 px-1 text-white')}>
                {s.kind === 'map' ? <MapTrifold size={12} /> : <ImageSquare size={12} />}
                <span className="num">{s.duration.toString().replace('.', ',')}s</span>
              </span>
            </div>
          )
        })}
      </div>
      {body.landing && (
        <div className="relative mt-1 h-4 text-[11px] text-fg-3">
          <span className="absolute flex -translate-x-1/2 items-center gap-1 whitespace-nowrap" style={{ left: `${(body.landing.t / total) * 100}%` }}>
            <AirplaneLanding size={12} /> hạ cánh
          </span>
        </div>
      )}
      {over && <p className="mt-2 text-xs text-danger">Gói hiện tại xuất tối đa {maxSeconds} giây, editor sẽ nhắc bạn cắt bớt.</p>}
    </div>
  )
}
