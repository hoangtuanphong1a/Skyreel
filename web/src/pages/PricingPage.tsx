import { Check, Minus, Sparkle } from '@phosphor-icons/react'
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router'
import { storageUsedBytes } from '../api/assets'
import { listProjects } from '../api/projects'
import { PLANS, perMonthVnd } from '../api/plans'
import type { PaidPlanId, Plan } from '../api/types'
import { usePlans, useUser } from '../app/session'
import { cx } from '../lib/format'
import { useT, type Key } from '../i18n'
import { Badge } from '../ui/Chip'

function Cell({ v }: { v: string | boolean }) {
  const { t } = useT()
  if (v === true) return <Check size={16} weight="bold" className="mx-auto text-accent" aria-label={t('pricing.yes')} />
  if (v === false) return <Minus size={16} className="mx-auto text-fg-3" aria-label={t('pricing.no')} />
  return <span>{v}</span>
}

/** Nút chính: viền sáng phía trên + bóng màu accent (theo token tham khảo). */
const PRIMARY = 'bg-accent text-accent-fg shadow-[inset_0_1px_0_rgb(255_255_255/0.18),0_6px_18px_-6px_var(--accent)] hover:bg-accent-hover'
const QUIET = 'bg-surface-2 text-fg shadow-[inset_0_1px_0_rgb(255_255_255/0.06)] ring-1 ring-line hover:bg-surface-3'

function Meter({ label, used, max, fmt }: { label: string; used: number; max: number | null; fmt: (n: number) => string }) {
  const { t } = useT()
  const pct = max ? Math.min(100, (used / max) * 100) : 0
  return (
    <div className="min-w-0">
      <div className="flex items-baseline justify-between gap-2 text-xs">
        <span className="text-fg-2">{label}</span>
        <span className="tabular-nums text-fg">{fmt(used)} <span className="text-fg-3">/ {max === null ? t('pricing.unlimited') : fmt(max)}</span></span>
      </div>
      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-surface-3" role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={max ?? undefined} aria-valuenow={used}>
        <div className={cx('h-full rounded-full', pct >= 90 ? 'bg-danger' : 'bg-accent')} style={{ width: `${max === null ? 8 : pct}%` }} />
      </div>
    </div>
  )
}

function UsagePanel() {
  const { user, plan } = useUser()
  const { t, tc, num, secs, date } = useT()
  const [usage, setUsage] = useState<{ projects: number; bytes: number } | null>(null)
  useEffect(() => {
    if (!user) return
    let alive = true
    Promise.all([listProjects(), storageUsedBytes()]).then(([p, b]) => { if (alive) setUsage({ projects: p.length, bytes: b }) }).catch(() => {})
    return () => { alive = false }
  }, [user])
  if (!user || user.role !== 'USER') return null
  const free = plan.id === 'free'
  const daysLeft = user.planExpiresAt ? Math.max(0, Math.ceil((new Date(user.planExpiresAt).getTime() - Date.now()) / 864e5)) : 0
  return (
    <section aria-labelledby="usage-title" className="mt-8 rounded-[16px] bg-surface p-5 ring-1 ring-line md:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 id="usage-title" className="text-xs text-fg-3">{t('pricing.usage')}</h2>
          <p className="mt-1 text-base font-semibold">{t('pricing.planName', { name: tc(plan.name) })}</p>
        </div>
        <p className={cx('text-xs', !free && daysLeft <= 3 ? 'text-danger' : 'text-fg-2')}>
          {free ? t('pricing.freeForever') : t('pricing.daysLeft', { n: daysLeft, d: date(user.planExpiresAt!) })}
        </p>
      </div>
      <div className="mt-5 grid gap-5 sm:grid-cols-3">
        <Meter label={t('pricing.row.projects')} used={usage?.projects ?? 0} max={plan.maxProjects} fmt={(n) => num(n)} />
        <Meter label={t('pricing.row.storage')} used={usage?.bytes ?? 0} max={plan.storageMb * 1024 * 1024} fmt={(b) => { const mb = b / 1048576; return mb >= 1000 ? `${num(mb / 1000, mb < 10000 ? 1 : 0)} GB` : `${num(Math.round(mb))} MB` }} />
        <div className="text-xs">
          <span className="text-fg-2">{t('pricing.row.length')}</span>
          <p className="mt-1 text-fg">{t('pricing.maxVideo', { d: secs(plan.maxSeconds) })}, {plan.exportLabel}</p>
        </div>
      </div>
    </section>
  )
}

type Feat = { text: string; on: boolean }

export function PricingPage() {
  const { user, plan: mine } = useUser()
  const order = usePlans()
  const nav = useNavigate()
  const buy = (id: PaidPlanId) => nav(user ? `/thanh-toan/${id}` : `/dang-nhap?next=${encodeURIComponent(`/thanh-toan/${id}`)}`)
  const { t, tc, num, vnd, secs, date } = useT()
  const storage = (mb: number) => (mb >= 1000 ? `${num(mb / 1000)} GB` : `${mb} MB`)
  const plans: Plan[] = [PLANS.free, ...order.map((id) => PLANS[id])]
  const firstAi = plans.find((p) => p.aiClips > 0)
  const isFree = (p: Plan) => p.id === 'free'

  const ROWS: { label: Key; get: (p: Plan) => string | boolean }[] = [
    { label: 'pricing.row.projects', get: (p) => (p.maxProjects === null ? t('pricing.unlimited') : num(p.maxProjects)) },
    { label: 'pricing.row.length', get: (p) => secs(p.maxSeconds) },
    { label: 'pricing.row.export', get: (p) => p.exportLabel },
    { label: 'pricing.row.ai', get: (p) => (p.aiClips ? num(p.aiClips) : false) },
    { label: 'pricing.row.watermark', get: (p) => !p.watermark },
    { label: 'pricing.row.brand', get: (p) => p.brand },
    { label: 'pricing.row.client', get: (p) => (p.clientWork === 'multi' ? t('pricing.multiBrand') : p.clientWork === 'yes') },
    { label: 'pricing.row.commercial', get: (p) => !isFree(p) },
    { label: 'pricing.row.storage', get: (p) => storage(p.storageMb) },
  ]

  return (
    <div className="mx-auto max-w-[1400px] px-4 py-10 md:px-6">
      <h1 className="text-[30px] font-bold leading-tight tracking-tight">{t('pricing.title')}</h1>
      <p className="mt-2 max-w-xl text-sm text-fg-2">{t('pricing.sub')}</p>

      <UsagePanel />

      <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 xl:items-start">
        {plans.map((p) => {
          const free = isFree(p)
          const current = user?.role === 'USER' && mine.id === p.id
          const featured = p.highlight
          const save = p.compareVnd && p.compareVnd > p.priceVnd ? p.compareVnd - p.priceVnd : 0
          const feats: Feat[] = [
            { text: p.maxProjects === null ? t('pricing.unlimitedProjects') : t('pricing.nProjects', { n: p.maxProjects }), on: true },
            { text: t('pricing.exportLen', { x: p.exportLabel, d: secs(p.maxSeconds) }), on: true },
            { text: t('pricing.storageFeat', { s: storage(p.storageMb) }), on: true },
            p.watermark ? { text: t('pricing.watermark'), on: false } : { text: t('pricing.noWatermark'), on: true },
            p.brand ? { text: t('pricing.brandOn'), on: true } : { text: t('pricing.noBrand'), on: false },
            ...(p.clientWork !== 'no' ? [{ text: p.clientWork === 'multi' ? t('pricing.multiBrand') : t('pricing.row.client'), on: true }] : []),
            free ? { text: t('pricing.nonCommercial'), on: false } : { text: t('pricing.commercial'), on: true },
          ]
          const sub = free ? t('pricing.freeSub') : save ? <><s>{vnd(p.compareVnd!)}</s> {t('pricing.monthly', { v: vnd(perMonthVnd(p)) })}</> : null
          const cta = current
            ? { label: free ? t('pricing.current') : t('pricing.renew'), onClick: free ? undefined : () => buy(p.id as PaidPlanId), primary: !free }
            : free
              ? { label: user ? t('pricing.freeIncluded') : t('pricing.freeCta'), onClick: user ? undefined : () => nav('/dang-nhap'), primary: false }
              : { label: t('pricing.register'), onClick: () => buy(p.id as PaidPlanId), primary: featured }
          /* Gói nổi bật đảo màu: nền gradient navy→blue, chữ sáng. Các gói khác nền surface. */
          const ink = featured ? 'text-white' : 'text-fg'
          const muted = featured ? 'text-mist/75' : 'text-fg-3'
          return (
            <div
              key={p.id}
              className={cx(
                'relative flex flex-col rounded-[24px] p-2 transition-[box-shadow,transform] duration-200',
                featured
                  ? 'bg-[linear-gradient(165deg,#0077b6_0%,#03045e_75%)] shadow-[0_30px_70px_-35px_rgb(0_119_182/0.9)] xl:-mt-3 xl:pb-5'
                  : 'bg-surface ring-1 ring-line hover:ring-line-strong',
              )}
            >
              {featured && (
                <span className="absolute -top-3 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-sky px-3 py-1 text-[11px] font-semibold text-navy shadow-[0_6px_16px_-6px_rgb(144_224_239/0.8)] xl:-top-6">
                  {t('pricing.popular')}
                </span>
              )}

              <div className={cx('rounded-[18px] p-4', featured ? 'bg-white/[0.07] ring-1 ring-white/10' : 'bg-surface-2/70')}>
                <div className="flex min-h-6 items-center justify-between gap-2">
                  <h2 className={cx('text-sm font-semibold', ink)}>{free ? tc(p.name) : t('pricing.planName', { name: tc(p.name) })}</h2>
                  {current ? <Badge tone="accent">{t('pricing.current')}</Badge>
                    : save ? <span className="rounded-full bg-accent-soft px-2 py-0.5 text-[11px] font-semibold text-accent">{t('pricing.save', { v: vnd(save) })}</span> : null}
                </div>
                <p className={cx('mt-1 min-h-10 text-xs leading-relaxed', muted)}>{tc(p.tagline)}</p>
                <p className={cx('mt-4 whitespace-nowrap text-[30px] font-bold leading-none tracking-tight tabular-nums', ink)}>{vnd(p.priceVnd)}</p>
                <p className={cx('mt-1.5 text-xs', muted)}>{t(`pricing.per.${p.id}`)}</p>
                <p className={cx('mt-1 min-h-4 text-[11px]', muted)}>{sub}</p>
                <button
                  type="button"
                  onClick={cta.onClick}
                  disabled={!cta.onClick}
                  className={cx(
                    'mt-4 h-10 w-full rounded-full text-[13px] font-semibold transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent enabled:active:translate-y-px disabled:cursor-default disabled:opacity-70',
                    featured ? 'bg-white text-navy hover:bg-mist' : cta.primary ? PRIMARY : QUIET,
                  )}
                >
                  {cta.label}
                </button>
                {current && !free && user?.planExpiresAt && <p className={cx('mt-2 text-center text-[11px]', muted)}>{t('pricing.until', { d: date(user.planExpiresAt) })}</p>}
              </div>

              <div className="px-3 pb-2 pt-4">
                <div className="flex items-start gap-2.5">
                  <span className={cx('flex h-7 w-7 shrink-0 items-center justify-center rounded-full', p.aiClips ? (featured ? 'bg-sky text-navy' : 'bg-accent-soft text-accent') : (featured ? 'bg-white/10 text-mist' : 'bg-surface-2 text-fg-3'))}>
                    <Sparkle size={14} weight="fill" aria-hidden />
                  </span>
                  <span className="min-w-0">
                    <span className={cx('block text-[13px] font-semibold', p.aiClips ? ink : featured ? 'text-mist' : 'text-fg-2')}>
                      {p.aiClips ? t('pricing.aiClips', { n: num(p.aiClips) }) : t('pricing.aiNone')}
                    </span>
                    <span className={cx('block text-[11px]', muted)}>
                      {p.aiClips ? t('pricing.aiHasSub') : firstAi ? t('pricing.aiFrom', { name: tc(firstAi.name) }) : ''}
                    </span>
                  </span>
                </div>

                <div className={cx('my-4 h-px', featured ? 'bg-white/10' : 'bg-line')} />

                <p className={cx('text-[11px] font-medium', muted)}>{t('pricing.includes')}</p>
                <ul className="mt-2.5 flex flex-col gap-2.5 text-[13px]">
                  {feats.map((f) => (
                    <li key={f.text} className={cx('flex items-start gap-2', f.on ? (featured ? 'text-white/90' : 'text-fg-2') : muted)}>
                      {f.on
                        ? <Check size={14} weight="bold" className={cx('mt-0.5 shrink-0', featured ? 'text-sky' : 'text-accent')} aria-hidden />
                        : <Minus size={14} weight="bold" className={cx('mt-0.5 shrink-0', muted)} aria-hidden />}
                      <span>{f.text}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )
        })}
      </div>

      <section aria-labelledby="how" className="mt-12 rounded-[16px] bg-surface p-6 ring-1 ring-line md:p-8">
        <h2 id="how" className="text-lg font-semibold">{t('pricing.howTitle')}</h2>
        <ol className="mt-5 grid gap-5 text-[13px] text-fg-2 md:grid-cols-3">
          {(['pricing.how1', 'pricing.how2', 'pricing.how3'] as const).map((k, i) => (
            <li key={k} className="flex gap-3">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-accent-soft text-xs font-semibold tabular-nums text-accent">{i + 1}</span>
              <span>{t(k)}</span>
            </li>
          ))}
        </ol>
      </section>

      <h2 className="mt-12 text-lg font-semibold">{t('pricing.compare')}</h2>
      <div className="mt-4 overflow-x-auto rounded-[16px] bg-surface ring-1 ring-line">
        <table className="w-full min-w-[760px] text-[13px]">
          <thead>
            <tr className="text-left">
              <th className="px-4 py-3 font-medium text-fg-3">{t('pricing.feature')}</th>
              {plans.map((p) => <th key={p.id} className="px-4 py-3 text-center font-semibold">{tc(p.name)}</th>)}
            </tr>
          </thead>
          <tbody>
            {ROWS.map((r, i) => (
              <tr key={r.label} className={i % 2 === 0 ? 'bg-surface-2/60' : ''}>
                <td className="px-4 py-3 text-fg-2">{t(r.label)}</td>
                {plans.map((p) => <td key={p.id} className="px-4 py-3 text-center"><Cell v={r.get(p)} /></td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
