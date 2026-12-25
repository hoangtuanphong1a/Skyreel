import { ArrowsOutSimple, FilmStrip, GlobeHemisphereEast, HandGrabbing, Play, Sparkle, Waveform } from '@phosphor-icons/react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useT, type Key } from '../i18n'
import { cx } from '../lib/format'
import { Viewer, type Mau } from '../pages/TemplatesPage'

/**
 * Vòng mẫu video ở trang chủ: ảnh bìa các mẫu xếp trên một vòng 3D quanh một khung video dọc.
 * Kéo chuột (hoặc vuốt) để quay; thả tay thì vòng trôi theo đà rồi dừng đúng vào một mẫu,
 * mẫu dừng ở giữa thì phát trong khung. Bấm khung giữa mở màn hình xem lớn.
 * Góc quay giữ trong ref và ghi thẳng vào style mỗi khung hình (không qua state) để kéo không giật.
 * Không có /mau/mau.json (thư mục chỉ có ở máy) thì không hiện gì.
 */

type Chip = { key: string; icon: ReactNode; color: string }
const CHIPS: Chip[] = [
  { key: 'map', icon: <GlobeHemisphereEast size={17} />, color: 'var(--c-blue)' },
  { key: 'voice', icon: <Waveform size={17} />, color: 'var(--c-cyan)' },
  { key: 'script', icon: <FilmStrip size={17} />, color: 'var(--c-navy)' },
]
type Slot = { kind: 'mau'; m: Mau; at: number } | { kind: 'chip'; c: Chip }

const AUTO_MS = 6000
const DRAG_DEG_PER_PX = 0.28

/** Chêm một nhãn kính sau vài mẫu để vòng có nhịp; nhãn không bao giờ được chọn. */
function buildSlots(list: Mau[]): Slot[] {
  const out: Slot[] = []
  let c = 0
  list.forEach((m, i) => {
    out.push({ kind: 'mau', m, at: i })
    if (i % 4 === 1 && c < CHIPS.length) out.push({ kind: 'chip', c: CHIPS[c++] })
  })
  return out
}

export function SampleOrbit({ onMake }: { onMake?: () => void }) {
  const [list, setList] = useState<Mau[] | null>(null)
  useEffect(() => {
    let alive = true
    fetch('/mau/mau.json')
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((d: Mau[]) => { if (alive && Array.isArray(d) && d.length) setList(d) })
      .catch(() => {})
    return () => { alive = false }
  }, [])
  return list ? <Ring list={list} onMake={onMake} /> : null
}

function Ring({ list, onMake }: { list: Mau[]; onMake?: () => void }) {
  const { t, lang } = useT()
  const [cur, setCur] = useState(0)        // mẫu đang ở giữa vòng, cũng là mẫu đang phát
  const [open, setOpen] = useState(false)
  const [radius, setRadius] = useState(540)
  const orbit = useRef<HTMLDivElement>(null)
  const spin = useRef<HTMLDivElement>(null)
  const reel = useRef<HTMLButtonElement>(null)
  const vids = useRef<(HTMLVideoElement | null)[]>([])
  const [slots] = useState(() => buildSlots(list))
  const [reduce] = useState(() => !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)
  const step = 360 / slots.length
  const st = useRef({ angle: 0, target: 0, idleAt: 0, cur: 0, open: false, drag: null as null | { x: number; a: number; v: number; t: number; lx: number; moved: boolean } })
  useEffect(() => { st.current.open = open }, [open])

  const norm = (d: number) => ((d % 360) + 540) % 360 - 180
  const slotOf = (at: number) => slots.findIndex((s) => s.kind === 'mau' && s.at === at)
  const frontAt = (a: number) => {
    let best = 0, bestD = Infinity
    slots.forEach((s, k) => { if (s.kind === 'mau') { const d = Math.abs(norm(a + step * k)); if (d < bestD) { bestD = d; best = s.at } } })
    return best
  }
  const goTo = (at: number) => { const s = st.current; s.target = s.angle + norm(-step * slotOf(at) - s.angle) }
  const move = (d: number) => { const s = st.current; goTo((frontAt(s.target) + d + list.length) % list.length); s.idleAt = performance.now() }
  // trong màn xem lớn: vòng nhảy thẳng tới mẫu mới, khung giữa đổi ngay
  const jump = (d: number) => {
    move(d)
    const s = st.current
    s.angle = s.target
    const at = frontAt(s.angle)
    s.cur = at; setCur(at)
  }

  useEffect(() => {
    const mq = window.matchMedia?.('(max-width: 759px)')
    const on = () => setRadius(mq?.matches ? 270 : 540)
    on()
    mq?.addEventListener?.('change', on)
    return () => mq?.removeEventListener?.('change', on)
  }, [])

  // mỗi khung hình: trôi về đích, để yên 6 giây thì sang mẫu kế.
  // Mẫu nào vừa quay tới giữa là chọn ngay (cả lúc đang kéo, đang trôi), không chờ vòng dừng.
  useEffect(() => {
    const s = st.current
    s.idleAt = performance.now()
    let raf = 0
    const tick = (now: number) => {
      if (!s.drag && !reduce && !s.open && now - s.idleAt > AUTO_MS) { goTo((frontAt(s.target) + 1) % list.length); s.idleAt = now }
      if (!s.drag) s.angle += (s.target - s.angle) * (reduce ? 1 : 0.14)
      if (spin.current) spin.current.style.transform = `rotateY(${s.angle}deg)`
      const at = frontAt(s.angle)
      if (at !== s.cur) { s.cur = at; setCur(at) }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
    // chạy một lần: hàm bên trong chỉ đọc ref và dữ liệu không đổi
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // mọi video nằm sẵn chồng lên nhau trong khung: đổi mẫu chỉ là bật lớp đó lên và phát, không tải lại
  useEffect(() => {
    vids.current.forEach((v, i) => {
      if (!v) return
      if (i === cur) { v.currentTime = 0; if (!reduce) v.play?.()?.catch(() => {}) }
      else v.pause?.()
    })
  }, [cur, reduce])

  const onDown = (e: React.PointerEvent) => {
    if (e.button !== 0) return
    st.current.drag = { x: e.clientX, a: st.current.angle, v: 0, t: e.timeStamp, lx: e.clientX, moved: false }
    orbit.current?.setPointerCapture?.(e.pointerId)
  }
  const onMove = (e: React.PointerEvent) => {
    const d = st.current.drag
    if (!d) return
    const dx = e.clientX - d.x
    if (Math.abs(dx) > 4) d.moved = true
    st.current.angle = st.current.target = d.a + dx * DRAG_DEG_PER_PX
    d.v = (e.clientX - d.lx) / Math.max(1, e.timeStamp - d.t); d.lx = e.clientX; d.t = e.timeStamp
  }
  const onUp = (e: React.PointerEvent) => {
    const s = st.current, d = s.drag
    if (!d) return
    s.drag = null; s.idleAt = performance.now()
    if (d.moved) { goTo(frontAt(s.angle + d.v * DRAG_DEG_PER_PX * 260)); return }
    // bấm thẳng: vào khung giữa thì mở xem lớn, vào một ảnh bìa thì quay ảnh đó ra giữa
    const under = document.elementsFromPoint?.(e.clientX, e.clientY) ?? []
    if (reel.current && under.some((n) => reel.current!.contains(n))) { setOpen(true); return }
    const hit = under.find((n) => n instanceof HTMLElement && n.dataset.at) as HTMLElement | undefined
    if (hit) goTo(Number(hit.dataset.at))
  }

  const m = list[cur]
  const near = (i: number) => { const d = Math.abs(i - cur); return Math.min(d, list.length - d) <= 1 }
  return (
    <div className="relative">
      <div
        ref={orbit}
        tabIndex={0}
        role="group"
        aria-roledescription={t('orbit.role')}
        aria-label={t('orbit.label')}
        onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}
        onKeyDown={(e) => {
          if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); move(e.key === 'ArrowRight' ? 1 : -1) }
          if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setOpen(true) }
        }}
        className="group/orbit relative h-[470px] cursor-grab touch-pan-y select-none overflow-x-clip outline-none [perspective:900px] active:cursor-grabbing md:h-[660px] md:overflow-x-visible md:[perspective:1600px]"
      >
        <div className="absolute left-1/2 top-[46%] h-0 w-0 [transform-style:preserve-3d] [transform:rotateX(-10deg)_rotateZ(-6deg)]">
          <div ref={spin} className="absolute [transform-style:preserve-3d] will-change-transform">
            {slots.map((s, k) => {
              const tf = `rotateY(${step * k}deg) translateZ(${radius}px) translateY(${(k % 3 - 1) * 26}px)`
              if (s.kind === 'chip') return (
                <div key={'c' + s.c.key} style={{ transform: tf }}
                  className="glass absolute -left-[98px] -top-[34px] flex h-[68px] w-[196px] items-center gap-3 rounded-card px-3.5">
                  <span className="flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-[10px] text-white" style={{ background: s.c.color }}>{s.c.icon}</span>
                  <span className="min-w-0">
                    <b className="block text-sm font-semibold text-fg">{t(`orbit.chip.${s.c.key}` as Key)}</b>
                    <small className="block truncate text-[11px] text-fg-3">{t(`orbit.chip.${s.c.key}.sub` as Key)}</small>
                  </span>
                </div>
              )
              return (
                <div key={s.m.id} data-at={s.at} style={{ transform: tf, backgroundImage: `url(${s.m.bia})` }}
                  className={cx('absolute -left-[78px] -top-[128px] h-[256px] w-[156px] cursor-pointer rounded-[18px] bg-surface-2 bg-cover bg-center shadow-[inset_0_0_0_1px_rgb(255_255_255/0.18),0_20px_40px_-20px_rgb(0_0_0/0.6)] transition-opacity duration-300',
                    s.at === cur && 'opacity-0')} />
              )
            })}
          </div>
        </div>

        <button
          ref={reel}
          type="button"
          tabIndex={-1}
          aria-label={t('orbit.open', { name: m.ten[lang] })}
          className="hero-reel absolute left-1/2 top-[46%] z-[2] aspect-[9/16] w-[200px] -translate-x-1/2 -translate-y-1/2 cursor-zoom-in overflow-hidden rounded-[30px] bg-[#05070d] group-focus-visible/orbit:outline-2 group-focus-visible/orbit:outline-offset-[12px] group-focus-visible/orbit:outline-cyan md:w-[270px]"
        >
          {list.map((x, i) => (
            <video
              key={x.id} ref={(el) => { vids.current[i] = el }} src={x.video} poster={x.bia} muted loop playsInline
              preload={i === cur ? 'auto' : near(i) ? 'auto' : 'metadata'}
              aria-hidden={i !== cur}
              className={cx('absolute inset-0 block h-full w-full object-cover', i === cur ? 'opacity-100' : 'opacity-0')}
            />
          ))}
          <span className="absolute inset-x-3.5 bottom-3.5 flex items-center gap-2 rounded-xl bg-[rgb(7_11_20/0.55)] px-2.5 py-2 text-left text-xs text-white backdrop-blur-md">
            <Play size={12} weight="fill" className="shrink-0 text-sky" />
            <span aria-live="polite" className="min-w-0 flex-1 truncate">{m.ten[lang]}</span>
            <ArrowsOutSimple size={14} className="shrink-0 opacity-80" />
          </span>
        </button>

        <div className="pointer-events-none absolute -top-8 left-0 z-[3] hidden text-[13px] leading-relaxed text-fg-2 lg:block">
          <div className="mb-3 h-px w-7 bg-fg-3" />
          <p className="max-w-[16ch]">{t('orbit.count', { n: list.length })}</p>
          <div className="mt-3 flex">
            {list.slice(0, 4).map((x) => <img key={x.id} src={x.bia} alt="" className="-mr-2 h-9 w-9 rounded-full object-cover ring-2 ring-bg" />)}
          </div>
        </div>
        <div className="pointer-events-none absolute -top-8 right-0 z-[3] hidden text-[13px] leading-relaxed text-fg-2 lg:block">
          <Sparkle size={20} weight="fill" className="mb-2 text-sky" />
          <div className="mb-3 h-px w-7 bg-fg-3" />
          <p>{t('orbit.note1')}<br />{t('orbit.note2')}</p>
        </div>

        <p className="pointer-events-none absolute bottom-1.5 left-1/2 flex -translate-x-1/2 items-center gap-2 whitespace-nowrap text-xs text-fg-3">
          <HandGrabbing size={16} className="text-sky" />{t('orbit.hint')}
        </p>
      </div>

      {open && (
        <Viewer
          m={m}
          onClose={() => { setOpen(false); st.current.idleAt = performance.now(); orbit.current?.focus({ preventScroll: true }) }}
          onPrev={() => jump(-1)}
          onNext={() => jump(1)}
          onMake={onMake ? () => { setOpen(false); onMake() } : undefined}
        />
      )}
    </div>
  )
}
