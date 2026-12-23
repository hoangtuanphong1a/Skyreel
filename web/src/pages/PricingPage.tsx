import { CaretDown, Check, Minus } from '@phosphor-icons/react'
import { useState } from 'react'
import { PLAN_ORDER, PLANS } from '../api/plans'
import type { Plan } from '../api/types'
import { useUser } from '../app/session'
import { cx } from '../lib/format'
import { useT, type Key } from '../i18n'
import { Button } from '../ui/Button'
import { Badge } from '../ui/Chip'
import { toast } from '../ui/Toast'

const FEATURED = 'pro'

function Cell({ v }: { v: string | boolean }) {
  const { t } = useT()
  if (v === true) return <Check size={16} weight="bold" className="mx-auto text-accent" aria-label={t('pricing.yes')} />
  if (v === false) return <Minus size={16} className="mx-auto text-fg-3" aria-label={t('pricing.no')} />
  return <span>{v}</span>
}

export function PricingPage() {
  const { user } = useUser()
  const [open, setOpen] = useState<number | null>(0)
  const { t, tc, num, vnd, secs } = useT()
  const ROWS: { label: Key; get: (p: Plan) => string | boolean }[] = [
    { label: 'pricing.row.projects', get: (p) => (p.maxProjects === null ? t('pricing.unlimited') : num(p.maxProjects)) },
    { label: 'pricing.row.length', get: (p) => secs(p.maxSeconds) },
    { label: 'pricing.row.export', get: (p) => tc(p.exportLabel) },
    { label: 'pricing.row.ai', get: (p) => (p.aiClips ? num(p.aiClips) : false) },
    { label: 'pricing.row.brand', get: (p) => p.brand },
    { label: 'pricing.row.client', get: (p) => (p.clientWork === 'multi' ? t('pricing.multiBrand') : p.clientWork === 'yes') },
    { label: 'pricing.row.storage', get: (p) => (p.storageMb >= 1000 ? `${num(p.storageMb / 1000)} GB` : `${p.storageMb} MB`) },
  ]
  const FAQ = ([1, 2, 3, 4] as const).map((i) => ({ q: t(`pricing.q${i}`), a: t(`pricing.a${i}`) }))
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 md:px-6">
      <h1 className="text-3xl font-bold tracking-tight md:text-4xl">{t('pricing.title')}</h1>
      <p className="mt-2 max-w-xl text-fg-2">{t('pricing.sub')}</p>

      <div className="mt-10 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {PLAN_ORDER.map((id) => {
          const p = PLANS[id]
          const current = user?.plan === id
          const featured = id === FEATURED
          return (
            <div key={id} className={cx('flex flex-col rounded-card border p-5', featured ? 'border-navy bg-navy text-mist' : 'border-line bg-surface')}>
              <div className="flex items-center justify-between">
                <h2 className="font-semibold">{tc(p.name)}</h2>
                {current ? <Badge tone="accent">{t('pricing.current')}</Badge> : featured ? <span className="rounded-full bg-cyan px-2 py-0.5 text-[11px] font-semibold text-navy">{t('pricing.popular')}</span> : null}
              </div>
              <p className="mt-4"><span className="num text-3xl font-bold tracking-tight">{vnd(p.priceVnd)}</span><span className={cx('text-sm', featured ? 'text-sky' : 'text-fg-3')}>{t('common.perMonth')}</span></p>
              <ul className={cx('mt-5 flex flex-col gap-2 text-sm', featured ? 'text-mist' : 'text-fg-2')}>
                <li>{p.maxProjects === null ? t('pricing.unlimitedProjects') : t('pricing.nProjects', { n: p.maxProjects })}</li>
                <li>{t('pricing.maxVideo', { d: secs(p.maxSeconds) })}</li>
                <li>{t('pricing.export', { x: tc(p.exportLabel) })}</li>
                <li>{p.aiClips ? t('pricing.aiClips', { n: p.aiClips }) : t('pricing.noAi')}</li>
              </ul>
              <div className="mt-auto pt-6">
                {current ? (
                  <Button variant="ghost" disabled className="w-full">{t('pricing.inUse')}</Button>
                ) : (
                  <Button
                    className={cx('w-full', featured && 'bg-cyan text-navy hover:bg-sky')}
                    variant={featured ? 'primary' : 'ghost'}
                    onClick={() => toast(p.priceVnd === 0 ? t('pricing.toastFree') : t('pricing.toastSoon'))}
                  >
                    {p.priceVnd === 0 ? t('pricing.useFree') : t('pricing.upgrade')}
                  </Button>
                )}
              </div>
            </div>
          )
        })}
      </div>

      <h2 className="mt-16 text-xl font-semibold">{t('pricing.compare')}</h2>
      <div className="mt-4 overflow-x-auto rounded-card border border-line bg-surface">
        <table className="w-full min-w-[640px] text-sm">
          <thead>
            <tr className="text-left">
              <th className="px-4 py-3 font-medium text-fg-3">{t('pricing.feature')}</th>
              {PLAN_ORDER.map((id) => <th key={id} className="px-4 py-3 text-center font-semibold">{tc(PLANS[id].name)}</th>)}
            </tr>
          </thead>
          <tbody>
            {ROWS.map((r, i) => (
              <tr key={r.label} className={i % 2 === 0 ? 'bg-surface-2/60' : ''}>
                <td className="px-4 py-3 text-fg-2">{t(r.label)}</td>
                {PLAN_ORDER.map((id) => <td key={id} className="px-4 py-3 text-center"><Cell v={r.get(PLANS[id])} /></td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h2 className="mt-16 text-xl font-semibold">{t('pricing.faq')}</h2>
      <div className="mt-4 max-w-3xl">
        {FAQ.map((f, i) => (
          <div key={f.q} className="border-b border-line">
            <button type="button" aria-expanded={open === i} onClick={() => setOpen(open === i ? null : i)} className="flex w-full items-center justify-between gap-4 py-4 text-left font-medium">
              {f.q}
              <CaretDown size={16} className={cx('shrink-0 text-fg-3 transition-transform', open === i && 'rotate-180')} />
            </button>
            {open === i && <p className="pb-4 text-sm text-fg-2">{f.a}</p>}
          </div>
        ))}
      </div>
    </div>
  )
}
