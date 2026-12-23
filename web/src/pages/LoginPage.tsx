import { ArrowRight, ArrowUpRight, ChatCircleDots, Eye, EyeSlash, Phone } from '@phosphor-icons/react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { useEffect, useRef, useState, type CSSProperties, type FormEvent, type KeyboardEvent, type PointerEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { ApiError } from '../api/http'
import { PLANS } from '../api/plans'
import { seedIfEmpty } from '../api/seed'
import { getSettings, zaloSource, type SiteSettings } from '../api/settings'
import { getUser, login } from '../api/user'
import { usePlans } from '../app/session'
import { useTheme } from '../app/useTheme'
import { cx } from '../lib/format'
import { Field } from '../ui/Field'
import { LangSwitch } from '../ui/LangSwitch'
import { Logo } from '../ui/Logo'
import { ZaloContact } from '../ui/ZaloContact'
import { useT, type Key } from '../i18n'

/*
 * Trang đăng nhập theo mẫu "một khung đen": cả trang là một khung bo tròn đặt giữa nền xanh.
 * Cột trái (cùng màu khung) chứa logo, form và liên hệ. Bên phải là một panel video lớn,
 * khuyết góc trên phải (nút Trang chủ, Bảng giá) và khuyết góc dưới trái (viên nút Đăng nhập
 * dài chạy từ cột trái sang). Các ô kính mờ nổi trên video ở cạnh phải.
 * Góc khuyết lõm làm bằng ô vuông nhỏ tô radial-gradient cùng màu khung.
 * Desktop có 2 thanh kéo: độ rộng cột đăng nhập và độ rộng cột QR (QR to theo cột).
 * Độ rộng lưu ở localStorage; bấm đúp thanh kéo để về mặc định.
 */

const FRAME = '#05060f'
const R = 28 // bán kính góc panel và góc khuyết (px)
const LAYOUT_KEY = 'skyreel.login.layout'
const LW = { def: 340, min: 300, max: 520 } // cột đăng nhập
const TW = { def: 280, min: 240, max: 440 } // cột ô kính (QR)

const KINDS: { id: 'bds' | 'review' | 'place'; label: Key; t1: Key; t2: Key; sub: Key }[] = [
  { id: 'bds', label: 'cat.bds', t1: 'hero.bds.t1', t2: 'hero.bds.t2', sub: 'hero.bds.sub' },
  { id: 'review', label: 'cat.review', t1: 'hero.review.t1', t2: 'hero.review.t2', sub: 'hero.review.sub' },
  { id: 'place', label: 'cat.place', t1: 'hero.place.t1', t2: 'hero.place.t2', sub: 'hero.place.sub' },
]

const clamp = (v: number, r: { min: number; max: number }) => Math.round(Math.min(r.max, Math.max(r.min, v)))

function readLayout() {
  try {
    const v = JSON.parse(localStorage.getItem(LAYOUT_KEY) ?? '{}') as { lw?: number; tw?: number }
    return { lw: clamp(Number(v.lw) || LW.def, LW), tw: clamp(Number(v.tw) || TW.def, TW) }
  } catch { return { lw: LW.def, tw: TW.def } }
}

/**
 * Thanh kéo dọc. dir = 1: kéo sang phải thì tăng; dir = -1: kéo sang trái thì tăng.
 * Bàn phím: mũi tên trái/phải đổi 16px, Home về mặc định.
 */
function Splitter({ label, value, range, def, dir, onChange, onCommit, className }: {
  label: string; value: number; range: { min: number; max: number }; def: number; dir: 1 | -1
  onChange: (v: number) => void; onCommit: () => void; className: string
}) {
  const start = useRef<{ x: number; v: number } | null>(null)
  const down = (e: PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId)
    start.current = { x: e.clientX, v: value }
  }
  const move = (e: PointerEvent<HTMLDivElement>) => {
    if (start.current) onChange(clamp(start.current.v + (e.clientX - start.current.x) * dir, range))
  }
  const up = () => { if (start.current) { start.current = null; onCommit() } }
  const key = (e: KeyboardEvent<HTMLDivElement>) => {
    const step = e.key === 'ArrowRight' ? 16 * dir : e.key === 'ArrowLeft' ? -16 * dir : 0
    if (step) { e.preventDefault(); onChange(clamp(value + step, range)); onCommit() }
    if (e.key === 'Home') { e.preventDefault(); onChange(def); onCommit() }
  }
  return (
    <div
      role="separator" aria-orientation="vertical" aria-label={label}
      aria-valuenow={value} aria-valuemin={range.min} aria-valuemax={range.max} tabIndex={0}
      onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onKeyDown={key}
      onDoubleClick={() => { onChange(def); onCommit() }}
      className={cx('group absolute z-20 hidden w-3 cursor-col-resize touch-none items-center justify-center focus-visible:outline-none lg:flex', className)}
    >
      <span className="h-12 w-1 rounded-full bg-white/15 transition-[height,background-color] duration-150 group-hover:h-20 group-hover:bg-cyan group-focus-visible:h-20 group-focus-visible:bg-cyan group-active:bg-cyan" />
    </div>
  )
}

/** Góc lõm: ô vuông R×R, phần trong bán kính quanh tâm `at` trong suốt, ngoài tô màu khung. */
function Corner({ at, className }: { at: '0 100%' | '100% 0'; className: string }) {
  const style: CSSProperties = { width: R, height: R, background: `radial-gradient(circle at ${at}, transparent ${R - 0.5}px, ${FRAME} ${R}px)` }
  return <span aria-hidden className={cx('pointer-events-none absolute hidden lg:block', className)} style={style} />
}

const INPUT = 'h-12 rounded-full border-transparent bg-white/[0.07] px-5 text-[15px] text-white shadow-[inset_0_0_0_1px_rgb(255_255_255/0.08)] focus:border-cyan focus:bg-white/[0.1]'
const TILE = 'rounded-[22px] bg-white/[0.08] p-4 text-white ring-1 ring-white/15 backdrop-blur-md'

function PricingTile() {
  const { t, vnd } = useT()
  const order = usePlans()
  const from = Math.min(...order.map((id) => PLANS[id].priceVnd))
  return (
    <Link to="/bang-gia" className={cx(TILE, 'group flex items-start justify-between gap-3 transition-colors hover:bg-white/[0.14]')}>
      <span>
        <span className="block text-[28px] font-bold leading-none tracking-tight tabular-nums">{vnd(from)}</span>
        <span className="mt-2 block text-xs leading-relaxed text-mist/80">{t('login.fromPrice')}</span>
      </span>
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full ring-1 ring-white/40 transition-colors group-hover:bg-white group-hover:text-navy">
        <ArrowUpRight size={15} />
      </span>
    </Link>
  )
}

function ZaloTile() {
  const { t } = useT()
  return (
    <section aria-labelledby="no-account" className={cx(TILE, 'flex min-h-0 flex-col items-center text-center lg:flex-1 lg:justify-center')}>
      <h2 id="no-account" className="text-base font-semibold">{t('login.noAccount')}</h2>
      <p className="mt-1 text-[11px] leading-relaxed text-mist/80">{t('login.contactSub')}</p>
      <ZaloContact className="mt-4 w-full" compact qrClassName="aspect-square w-full max-w-[min(100%,300px)] lg:max-w-[min(100%,44vh)]" />
    </section>
  )
}

function VideoPanel({ tw, setTw, commit }: { tw: number; setTw: (v: number) => void; commit: () => void }) {
  const { t } = useT()
  const reduce = useReducedMotion()
  const [kind, setKind] = useState(KINDS[0])
  return (
    <section
      className="relative isolate order-2 flex min-h-[560px] flex-col overflow-hidden bg-navy p-4 lg:order-2 lg:min-h-0 lg:p-5"
      style={{ borderRadius: R }}
    >
      {reduce
        ? <img src="/media/hero-bg.jpg" alt="" className="absolute inset-0 -z-10 h-full w-full object-cover" />
        : <video className="absolute inset-0 -z-10 h-full w-full object-cover" src="/media/hero-bg.mp4" poster="/media/hero-bg.jpg" autoPlay muted loop playsInline preload="auto" aria-hidden />}
      <div aria-hidden className="absolute inset-0 -z-10 bg-[linear-gradient(90deg,rgb(3_4_94/0.7)_0%,rgb(3_4_94/0.15)_55%,rgb(3_4_94/0.45)_100%)]" />

      {/* Loại video, góc trên trái */}
      <div role="group" aria-label={t('login.kinds')} className="flex w-fit max-w-full gap-1 overflow-x-auto [scrollbar-width:none]">
        {KINDS.map((k) => (
          <button
            key={k.id} type="button" aria-pressed={kind.id === k.id} onClick={() => setKind(k)}
            className={cx(
              'h-8 shrink-0 whitespace-nowrap rounded-full px-2.5 text-[11px] font-medium ring-1 transition-colors sm:px-4 sm:text-xs',
              kind.id === k.id ? 'bg-white/90 text-navy ring-white' : 'text-white/85 ring-white/35 hover:bg-white/10',
            )}
          >
            {t(k.label)}
          </button>
        ))}
      </div>

      {/* Khuyết góc trên phải: nút điều hướng */}
      <div className="absolute right-0 top-0 hidden gap-2 pb-3 pl-3 lg:flex" style={{ background: FRAME, borderBottomLeftRadius: R }}>
        <Corner at="0 100%" className="top-0 -left-7" />
        <Corner at="0 100%" className="-bottom-7 right-0" />
        <Link to="/" className="flex h-11 items-center rounded-full px-6 text-[13px] font-medium text-white ring-1 ring-white/30 transition-colors hover:bg-white/10">{t('nav.home')}</Link>
        <Link to="/bang-gia" className="flex h-11 items-center rounded-full bg-blue px-6 text-[13px] font-semibold text-white transition-colors hover:bg-cyan hover:text-navy">{t('login.pricingTile')}</Link>
      </div>

      {/* Tiêu đề */}
      <div className="mt-auto max-w-xl pb-6 pt-24 lg:mb-[84px] lg:max-w-[min(560px,calc(100%-var(--tw)-48px))] lg:pb-0 lg:pl-2">
        <AnimatePresence mode="wait">
          <motion.div
            key={kind.id}
            initial={reduce ? false : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduce ? undefined : { opacity: 0, y: -8 }}
            transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
          >
            <p className="text-[30px] font-bold leading-[1.1] tracking-tight text-white lg:text-[44px]">
              {t(kind.t1)}<br /><span className="text-sky">{t(kind.t2)}</span>
            </p>
            <p className="mt-3 max-w-md text-sm leading-relaxed text-white/75">{t(kind.sub)}</p>
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Ô kính mờ cạnh phải, kéo cạnh trái để đổi độ rộng */}
      <div className="flex flex-col gap-3 lg:absolute lg:bottom-5 lg:right-5 lg:top-[76px] lg:w-[var(--tw)]">
        <Splitter label={t('login.resizeQr')} value={tw} range={TW} def={TW.def} dir={-1} onChange={setTw} onCommit={commit} className="-left-4 top-0 bottom-0" />
        <PricingTile />
        <ZaloTile />
      </div>

      {/* Khuyết góc dưới trái: chỗ cho viên nút Đăng nhập */}
      <div className="absolute bottom-0 left-0 hidden h-[72px] w-[232px] lg:block" style={{ background: FRAME, borderTopRightRadius: R }}>
        <Corner at="100% 0" className="-top-7 left-0" />
        <Corner at="100% 0" className="-right-7 bottom-0" />
      </div>
    </section>
  )
}

function ContactLine({ s }: { s: SiteSettings | null }) {
  const { t } = useT()
  const link = s ? zaloSource(s) : ''
  if (!s?.phone && !link) return null
  return (
    <div className="text-xs text-fg-3">
      <p className="mb-2 text-base font-semibold text-fg">{t('login.contact')}</p>
      <div className="flex flex-col gap-1.5">
        {s?.phone && <a href={`tel:${s.phone.replace(/\s/g, '')}`} className="inline-flex w-fit items-center gap-1.5 hover:text-fg"><Phone size={14} /> {s.phone}</a>}
        {link && <a href={link} target="_blank" rel="noopener noreferrer" className="inline-flex w-fit items-center gap-1.5 hover:text-fg"><ChatCircleDots size={14} /> Zalo</a>}
      </div>
    </div>
  )
}

export function LoginPage() {
  useTheme('dark')
  const nav = useNavigate()
  const { t, tc } = useT()
  const [params] = useSearchParams()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [show, setShow] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [settings, setSettings] = useState<SiteSettings | null>(null)
  const [layout, setLayout] = useState(readLayout)
  const commit = () => setLayout((l) => { try { localStorage.setItem(LAYOUT_KEY, JSON.stringify(l)) } catch { /* bộ nhớ đầy hoặc bị chặn: bỏ qua */ } return l })

  const next = params.get('next')
  const target = next && next.startsWith('/') && !next.startsWith('//') ? next : '/'

  useEffect(() => {
    let alive = true
    getUser().then((u) => { if (alive && u) nav(target, { replace: true }) })
    getSettings().then((s) => { if (alive) setSettings(s) })
    return () => { alive = false }
  }, [nav, target])

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (!username.trim() || !password) { setError(t('login.missing')); return }
    setBusy(true)
    try {
      await login(username, password)
      await seedIfEmpty()
      nav(target, { replace: true })
    } catch (err) {
      setError(err instanceof ApiError && err.status !== 0 && err.status < 500 ? tc(err.message) : t('login.failed'))
      setBusy(false)
    }
  }

  const vars = { background: FRAME, borderRadius: R + 12, '--lw': `${layout.lw}px`, '--tw': `${layout.tw}px` } as CSSProperties

  return (
    <div className="flex min-h-[100dvh] items-center justify-center bg-[radial-gradient(ellipse_at_25%_15%,rgb(0_180_216/0.55)_0%,transparent_50%),linear-gradient(160deg,#0077b6_0%,#03045e_80%)] p-3 text-fg sm:p-6 lg:p-8">
      <div
        className="relative grid w-full max-w-[1400px] gap-3 p-3 shadow-[0_40px_120px_-40px_rgb(2_3_15/0.9)] ring-1 ring-white/10 lg:h-[min(820px,calc(100dvh-64px))] lg:min-h-[640px] lg:grid-cols-[var(--lw)_1fr]"
        style={vars}
      >
        <VideoPanel tw={layout.tw} setTw={(tw) => setLayout((l) => ({ ...l, tw }))} commit={commit} />

        <Splitter
          label={t('login.resizeForm')} value={layout.lw} range={LW} def={LW.def} dir={1}
          onChange={(lw) => setLayout((l) => ({ ...l, lw }))} onCommit={commit}
          className="left-[calc(var(--lw)+12px)] top-6 bottom-[96px]"
        />

        <form onSubmit={submit} noValidate className="order-1 flex flex-col px-3 pb-3 pt-4 lg:order-1 lg:px-5 lg:pb-[84px] lg:pt-4">
          <div className="flex items-center justify-between"><Logo /><LangSwitch /></div>

          <div className="my-auto py-10">
            <h1 className="text-[34px] font-bold leading-tight tracking-tight text-white">{t('login.title')}</h1>
            <p className="mt-2 max-w-[34ch] text-sm leading-relaxed text-fg-2">{t('login.formSub')}</p>
            <div className="mt-8 flex flex-col gap-5">
              <Field inputClassName={INPUT} label={t('login.username')} autoComplete="username" autoCapitalize="none" spellCheck={false} value={username} onChange={(e) => { setUsername(e.target.value); setError('') }} />
              <Field
                inputClassName={cx(INPUT, 'pr-12')}
                label={t('login.password')}
                type={show ? 'text' : 'password'}
                autoComplete="current-password"
                value={password}
                onChange={(e) => { setPassword(e.target.value); setError('') }}
                error={error}
                suffix={
                  <button type="button" onClick={() => setShow((v) => !v)} aria-label={show ? t('login.hidePw') : t('login.showPw')} aria-pressed={show} className="mr-2 rounded-full p-1.5 text-fg-3 hover:text-fg">
                    {show ? <EyeSlash size={18} /> : <Eye size={18} />}
                  </button>
                }
              />
            </div>
          </div>

          <ContactLine s={settings} />

          {/* Viên nút dài: mobile nằm trong luồng, desktop chạy từ cột trái sang góc khuyết dưới */}
          <button
            type="submit" disabled={busy}
            className="group mt-6 flex h-[60px] w-full items-center gap-3 rounded-full bg-accent pl-2 pr-6 text-[15px] font-semibold text-accent-fg shadow-[0_12px_32px_-12px_var(--accent)] transition-colors hover:bg-accent-hover disabled:opacity-70 lg:absolute lg:bottom-3 lg:left-3 lg:mt-0 lg:w-[calc(var(--lw)+232px)]"
          >
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-navy text-white transition-transform group-enabled:group-hover:translate-x-1">
              <ArrowRight size={18} weight="bold" />
            </span>
            <span className="flex-1 text-center">{busy ? t('login.busy') : t('login.title')}</span>
          </button>
        </form>
      </div>
    </div>
  )
}
