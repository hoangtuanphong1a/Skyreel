import { ArrowLeft, CheckCircle, Copy, Hourglass, WarningCircle } from '@phosphor-icons/react'
import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router'
import { ApiError } from '../api/http'
import { cancelOrder, createOrder, getOrder, vietQrUrl, type Order } from '../api/orders'
import { PLANS, PLAN_ORDER, effectivePlan } from '../api/plans'
import type { PaidPlanId } from '../api/types'
import { refreshMe } from '../api/user'
import { useUser } from '../app/session'
import { cx } from '../lib/format'
import { useT } from '../i18n'
import { Skeleton } from '../ui/Skeleton'
import { toast } from '../ui/Toast'

const POLL_MS = 5000
const PRIMARY = 'bg-accent text-accent-fg shadow-[inset_0_1px_0_rgb(255_255_255/0.18),0_6px_18px_-6px_var(--accent)] hover:bg-accent-hover'
const QUIET = 'bg-surface-2 text-fg ring-1 ring-line hover:bg-surface-3'

function CopyRow({ label, value, display }: { label: string; value: string; display?: string }) {
  const { t } = useT()
  return (
    <div className="flex items-center justify-between gap-3 py-2.5">
      <dt className="text-xs text-fg-3">{label}</dt>
      <dd className="flex min-w-0 items-center gap-2">
        <span className="num truncate text-sm font-semibold">{display ?? value}</span>
        <button
          type="button"
          aria-label={t('checkout.copy', { x: label })}
          onClick={() => { void navigator.clipboard?.writeText(value); toast(t('checkout.copied'), 'success') }}
          className="rounded-ctl p-1.5 text-fg-3 hover:bg-surface-2 hover:text-fg focus-visible:outline-2 focus-visible:outline-accent"
        >
          <Copy size={15} />
        </button>
      </dd>
    </div>
  )
}

export function CheckoutPage() {
  const { plan: planParam } = useParams()
  const [params, setParams] = useSearchParams()
  const nav = useNavigate()
  const { user } = useUser()
  const { t, tc, vnd, date } = useT()
  const [order, setOrder] = useState<Order | null>(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const planCode = PLAN_ORDER.includes(planParam as PaidPlanId) ? (planParam as PaidPlanId) : null
  const code = params.get('don')

  const start = useCallback(async () => {
    if (!planCode) return
    setBusy(true); setError('')
    try {
      const o = await createOrder(planCode)
      setOrder(o)
      setParams({ don: o.code }, { replace: true })
    } catch (e) {
      setError(e instanceof ApiError ? tc(e.message) : t('login.failed'))
    } finally { setBusy(false) }
  }, [planCode, setParams, t, tc])

  // Có mã đơn trên URL (tải lại trang) thì đọc đơn đó, không tạo đơn mới.
  useEffect(() => {
    if (!planCode) return
    if (!code) { void start(); return }
    getOrder(code).then(setOrder).catch(() => { setParams({}, { replace: true }) })
  }, [code, planCode]) // eslint-disable-line react-hooks/exhaustive-deps

  // Hỏi trạng thái đến khi đơn không còn chờ.
  useEffect(() => {
    if (!order || order.status !== 'PENDING') return
    const id = setInterval(async () => {
      try {
        const o = await getOrder(order.code)
        setOrder(o)
        if (o.status === 'PAID') await refreshMe()
      } catch { /* mạng chập chờn: lần sau hỏi lại */ }
    }, POLL_MS)
    return () => clearInterval(id)
  }, [order])

  if (!planCode) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <p className="text-fg-2">{t('checkout.badPlan')}</p>
        <Link to="/bang-gia" className="mt-4 inline-block text-sm font-medium text-accent hover:underline">{t('common.seePricing')}</Link>
      </div>
    )
  }

  const plan = PLANS[planCode]
  const active = effectivePlan(user)
  const paid = order?.status === 'PAID'
  const replacing = !paid && user?.role === 'USER' && active.id !== 'free' && active.id !== planCode
  const extending = !paid && user?.role === 'USER' && active.id === planCode
  const qr = order ? vietQrUrl(order) : null

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 md:px-6">
      <Link to="/bang-gia" className="inline-flex items-center gap-1.5 text-sm text-fg-2 hover:text-fg"><ArrowLeft size={15} /> {t('nav.pricing')}</Link>
      <h1 className="mt-4 text-[30px] font-bold leading-tight tracking-tight">{t('checkout.title')}</h1>

      <div className="mt-8 grid items-start gap-5 lg:grid-cols-[1fr_1.1fr]">
        <section aria-labelledby="sum" className="rounded-[16px] bg-surface p-5 ring-1 ring-line md:p-6">
          <h2 id="sum" className="text-xs text-fg-3">{t('checkout.summary')}</h2>
          <p className="mt-1 text-lg font-semibold">{t('pricing.planName', { name: tc(plan.name) })}</p>
          <p className="text-xs text-fg-3">{tc(plan.tagline)}</p>
          <dl className="mt-5 divide-y divide-line border-t border-line text-sm">
            <div className="flex justify-between py-2.5"><dt className="text-fg-2">{t('checkout.duration')}</dt><dd className="num">{t('checkout.days', { n: plan.durationDays })}</dd></div>
            <div className="flex justify-between py-2.5"><dt className="text-fg-2">{t('checkout.total')}</dt><dd className="num text-lg font-bold">{vnd(order?.amountVnd ?? plan.priceVnd)}</dd></div>
          </dl>
          {extending && user?.planExpiresAt && <p className="mt-4 rounded-ctl bg-accent-soft p-3 text-xs text-fg">{t('checkout.extend', { d: date(user.planExpiresAt) })}</p>}
          {replacing && (
            <p className="mt-4 flex gap-2 rounded-ctl bg-surface-2 p-3 text-xs text-fg ring-1 ring-line-strong">
              <WarningCircle size={16} className="shrink-0 text-danger" />
              {t('checkout.replace', { cur: tc(active.name), d: date(user!.planExpiresAt!) })}
            </p>
          )}
        </section>

        <section aria-labelledby="pay" aria-live="polite" className="rounded-[16px] bg-surface p-5 ring-1 ring-line md:p-6">
          <h2 id="pay" className="sr-only">{t('checkout.payTitle')}</h2>
          {error ? (
            <div className="py-6 text-center">
              <p className="text-sm text-danger">{error}</p>
              <button type="button" onClick={start} disabled={busy} className={cx('mt-4 h-9 rounded-[10px] px-4 text-[13px] font-semibold', QUIET)}>{t('common.retry')}</button>
            </div>
          ) : !order ? (
            <div className="flex flex-col items-center gap-4 py-4"><Skeleton className="h-56 w-56 rounded-ctl" /><Skeleton className="h-4 w-48" /></div>
          ) : order.status === 'PAID' ? (
            <div className="flex flex-col items-center py-8 text-center">
              <CheckCircle size={48} weight="fill" className="text-success" />
              <p className="mt-3 text-lg font-semibold">{t('checkout.paid')}</p>
              <p className="mt-1 text-sm text-fg-2">{user?.planExpiresAt ? t('pricing.until', { d: date(user.planExpiresAt) }) : null}</p>
              <button type="button" onClick={() => nav('/')} className={cx('mt-6 h-10 rounded-[10px] px-5 text-[13px] font-semibold', PRIMARY)}>{t('checkout.goMake')}</button>
            </div>
          ) : order.status !== 'PENDING' ? (
            <div className="py-8 text-center">
              <p className="text-sm text-fg-2">{order.status === 'EXPIRED' ? t('checkout.expired') : t('checkout.cancelled')}</p>
              <button type="button" onClick={start} disabled={busy} className={cx('mt-4 h-9 rounded-[10px] px-4 text-[13px] font-semibold', PRIMARY)}>{t('checkout.newOrder')}</button>
            </div>
          ) : (
            <>
              {qr ? (
                <img src={qr} alt={t('checkout.qrAlt')} width={260} height={300} className="mx-auto block h-auto w-[260px] rounded-ctl bg-white p-2" />
              ) : (
                <p className="rounded-ctl bg-surface-2 p-4 text-center text-sm text-fg-2">{t('checkout.noBank')}</p>
              )}
              {qr && <p className="mt-3 text-center text-xs text-fg-3">{t('checkout.scan')}</p>}
              {order.payment?.bankAccount && (
                <dl className="mt-5 divide-y divide-line border-y border-line">
                  <CopyRow label={t('checkout.bank')} value={order.payment.bankCode ?? ''} />
                  <CopyRow label={t('checkout.account')} value={order.payment.bankAccount} />
                  {order.payment.bankHolder && <CopyRow label={t('checkout.holder')} value={order.payment.bankHolder} />}
                  <CopyRow label={t('checkout.amount')} value={String(order.amountVnd)} display={vnd(order.amountVnd)} />
                  <CopyRow label={t('checkout.content')} value={order.code} />
                </dl>
              )}
              <p className="mt-4 flex items-center justify-center gap-2 text-xs text-fg-2">
                <Hourglass size={14} className="text-accent motion-safe:animate-pulse" />
                {t('checkout.waiting', { d: new Date(order.expiresAt).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }) + ' ' + date(order.expiresAt) })}
              </p>
              <button
                type="button"
                onClick={async () => { await cancelOrder(order.code).catch(() => {}); setOrder({ ...order, status: 'CANCELLED' }) }}
                className="mx-auto mt-3 block text-xs text-fg-3 underline-offset-2 hover:text-fg hover:underline"
              >
                {t('checkout.cancel')}
              </button>
            </>
          )}
        </section>
      </div>
    </div>
  )
}
