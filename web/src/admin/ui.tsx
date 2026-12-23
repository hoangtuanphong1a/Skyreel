import type { ReactNode } from 'react'
import { PLANS } from '../api/plans'
import type { PaidPlanId } from '../api/types'
import { cx } from '../lib/format'
import type { UserStatus } from './api'

export const vnd = (n: number) => `${n.toLocaleString('vi-VN')}đ`
export const dt = (v: string | null | undefined) => (v ? new Date(v).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' }) : '-')
export const dtt = (v: string | null | undefined) => (v ? new Date(v).toLocaleString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '-')
export const planName = (code: string | null | undefined) => (code && code in PLANS ? PLANS[code as PaidPlanId].name : code ?? '-')
export const isActivePlan = (exp: string | null) => !!exp && new Date(exp).getTime() > Date.now()

/** Đầu trang con, cùng kiểu PageHeader của cvtot: tiêu đề, mô tả ngắn, nút bên phải. */
export function PageHeader({ title, description, actions }: { title: string; description?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0 space-y-1">
        <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
        {description && <p className="max-w-[65ch] text-sm text-fg-2">{description}</p>}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
    </div>
  )
}

/** Khối nội dung: viền mảnh 1px, bo 16px (cùng kiểu trang Bảng giá). */
export function Panel({ title, action, children, className, pad = true }: { title?: ReactNode; action?: ReactNode; children: ReactNode; className?: string; pad?: boolean }) {
  return (
    <section className={cx('rounded-[16px] bg-surface ring-1 ring-line', className)}>
      {(title || action) && (
        <header className="flex items-center justify-between gap-3 border-b border-line px-5 py-3.5">
          {title && <h2 className="text-sm font-semibold">{title}</h2>}
          {action}
        </header>
      )}
      <div className={pad ? 'p-5' : ''}>{children}</div>
    </section>
  )
}

export function Stat({ label, value, sub, tone }: { label: string; value: ReactNode; sub?: ReactNode; tone?: 'warn' }) {
  return (
    <div className="rounded-[16px] bg-surface p-5 ring-1 ring-line">
      <p className="text-xs text-fg-3">{label}</p>
      <p className={cx('num mt-2 text-[26px] font-bold leading-none tracking-tight', tone === 'warn' && 'text-danger')}>{value}</p>
      {sub && <p className="mt-2 text-xs text-fg-2">{sub}</p>}
    </div>
  )
}

export function Pill({ children, tone = 'neutral' }: { children: ReactNode; tone?: 'neutral' | 'accent' | 'danger' | 'success' }) {
  return (
    <span className={cx(
      'inline-flex h-5 items-center whitespace-nowrap rounded-full px-2 text-[11px] font-medium',
      tone === 'neutral' && 'bg-surface-2 text-fg-2',
      tone === 'accent' && 'bg-accent-soft text-accent',
      tone === 'danger' && 'bg-[rgb(229_72_77/0.15)] text-danger',
      tone === 'success' && 'bg-[rgb(48_164_108/0.15)] text-success',
    )}>{children}</span>
  )
}

export function PlanPill({ code, exp }: { code: string | null; exp: string | null }) {
  if (!code) return <Pill>Chưa có gói</Pill>
  return isActivePlan(exp) ? <Pill tone="accent">{planName(code)} đến {dt(exp)}</Pill> : <Pill tone="danger">{planName(code)} hết hạn</Pill>
}

const STATUS: Record<UserStatus, { label: string; tone: 'success' | 'neutral' | 'danger' }> = {
  ACTIVE: { label: 'Hoạt động', tone: 'success' },
  INACTIVE: { label: 'Tạm khoá', tone: 'neutral' },
  BANNED: { label: 'Cấm', tone: 'danger' },
}
export function StatusPill({ status }: { status: UserStatus }) {
  const s = STATUS[status]
  return <Pill tone={s.tone}>{s.label}</Pill>
}

export function TagChip({ name, color, onRemove }: { name: string; color: string; onRemove?: () => void }) {
  return (
    <span className="inline-flex h-6 items-center gap-1.5 rounded-full bg-surface-2 pl-2 pr-2.5 text-[11px] font-medium text-fg ring-1 ring-line">
      <span className="h-2 w-2 rounded-full" style={{ background: color }} aria-hidden />
      {name}
      {onRemove && <button type="button" onClick={onRemove} aria-label={`Bỏ thẻ ${name}`} className="-mr-1 ml-0.5 rounded-full px-1 text-fg-3 hover:text-fg">×</button>}
    </span>
  )
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className="px-5 py-10 text-center text-sm text-fg-3">{children}</p>
}

/** Bảng dữ liệu gọn: tiêu đề cột nhỏ, hàng cách nhau bằng đường kẻ mảnh. */
export function Table({ head, children, minWidth = 720 }: { head: ReactNode[]; children: ReactNode; minWidth?: number }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-[13px]" style={{ minWidth }}>
        <thead>
          <tr className="border-b border-line text-left text-xs text-fg-3">
            {head.map((h, i) => <th key={i} className="whitespace-nowrap px-4 py-2.5 font-medium">{h}</th>)}
          </tr>
        </thead>
        <tbody className="divide-y divide-line">{children}</tbody>
      </table>
    </div>
  )
}

export const PALETTE = ['#03045e', '#0077b6', '#00b4d8', '#90e0ef', '#caf0f8']
