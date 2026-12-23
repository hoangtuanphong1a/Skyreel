import {
  ArrowRight, ArrowUpRight, CalendarX, ChartBar, CheckCircle, CheckSquare, ArrowClockwise, Cpu, CurrencyCircleDollar, Crown,
  Receipt, ShieldCheck, Tag, UsersThree,
} from '@phosphor-icons/react'
import type { Icon } from '@phosphor-icons/react'
import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { Link } from 'react-router'
import { useUser } from '../app/session'
import { cx } from '../lib/format'
import { Skeleton } from '../ui/Skeleton'
import { adminApi, type Stats } from './api'
import { dt, planName, vnd } from './ui'

/*
 * Tổng quan quản trị, bố cục bento theo dashboard admin của cvtot:
 * lời chào, thẻ khách hàng có cột 7 ngày, thẻ "Trung tâm điều hành", cột Cần xử lý,
 * bốn ô số có xu hướng tuần, và bản đồ nhiệt 14 ngày. Màu đổi sang bảng màu SkyReel.
 * Mọi con số lấy từ GET /admin/stats.
 */

type Day = Stats['days'][number]
const WEEKDAY = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7']
const num = (n: number) => n.toLocaleString('vi-VN')
const asDate = (key: string) => new Date(key + 'T00:00:00')

function uptime(sec: number) {
  const d = Math.floor(sec / 86400), h = Math.floor((sec % 86400) / 3600), m = Math.floor((sec % 3600) / 60)
  return d ? `${d} ngày ${h} giờ` : h ? `${h} giờ ${m} phút` : `${m} phút`
}

/** 7 ngày gần nhất so với 7 ngày trước đó. */
function weekTrend(days: Day[], pick: (d: Day) => number) {
  const last = days.slice(-14)
  const prev = last.slice(0, 7).reduce((a, d) => a + pick(d), 0)
  const cur = last.slice(7).reduce((a, d) => a + pick(d), 0)
  return { cur, prev, pct: prev > 0 ? Math.round(((cur - prev) / prev) * 100) : null }
}

/* ---------------------------------------------------------------- khối dùng chung */

function Card({ className, children }: { className?: string; children: ReactNode }) {
  return <section className={cx('rounded-[16px] bg-surface p-5 ring-1 ring-line', className)}>{children}</section>
}

function CardHeader({ icon: I, title, to, linkLabel = 'Xem tất cả' }: { icon: Icon; title: string; to?: string; linkLabel?: string }) {
  return (
    <div className="flex items-center justify-between gap-2">
      <div className="flex items-center gap-2.5">
        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-surface-2 text-accent ring-1 ring-line"><I size={16} /></span>
        <h2 className="text-sm font-semibold">{title}</h2>
      </div>
      {to && <Link to={to} className="rounded-full px-3 py-1 text-xs text-fg-2 ring-1 ring-line transition-colors hover:bg-surface-2 hover:text-fg">{linkLabel}</Link>}
    </div>
  )
}

/* ---------------------------------------------------------------- thẻ khách hàng */

/** Tổng khách, kèm cột khách mới mỗi ngày trong 7 ngày; ngày đông nhất được làm nổi. */
function CustomersCard({ s, className }: { s: Stats | null; className?: string }) {
  const days = (s?.days ?? []).slice(-7)
  const max = Math.max(1, ...days.map((d) => d.users))
  const peak = days.reduce((best, d, i) => (d.users > days[best].users ? i : best), days.length - 1)
  const week = days.reduce((a, d) => a + d.users, 0)
  return (
    <Card className={cx('flex flex-col', className)}>
      <CardHeader icon={UsersThree} title="Khách hàng" to="/quan-tri/khach-hang" />
      {s ? <p className="tabular-nums mt-5 text-4xl font-semibold tracking-tight">{num(s.customers.total)}</p> : <Skeleton className="mt-5 h-10 w-28" />}
      <p className="mt-1 text-sm text-fg-2">tài khoản, <span className="text-fg">{num(week)}</span> tạo mới trong 7 ngày</p>
      <div className="mt-auto pt-14">
        {!s ? <Skeleton className="h-32 w-full" /> : (
          <ul className="flex h-32 items-end gap-1.5" aria-label="Khách mới theo ngày">
            {days.map((d, i) => {
              const hot = i === peak && d.users > 0
              const day = asDate(d.date)
              return (
                <li key={d.date} className="relative flex h-full flex-1 flex-col justify-end">
                  {hot && (
                    <span className={cx(
                      'pointer-events-none absolute -top-1 z-10 -translate-y-full whitespace-nowrap rounded-lg bg-surface-3 px-2.5 py-1.5 text-[11px] leading-tight ring-1 ring-line',
                      i >= days.length - 2 ? 'right-0' : i <= 1 ? 'left-0' : 'left-1/2 -translate-x-1/2',
                    )}>
                      <span className="block text-fg-3">{i === days.length - 1 ? 'Hôm nay' : WEEKDAY[day.getDay()]}</span>
                      <span className="tabular-nums font-semibold">{d.users} khách mới</span>
                    </span>
                  )}
                  <span
                    title={`${dt(d.date)}: ${d.users} khách mới`}
                    style={{ height: `${Math.max(10, (d.users / max) * 100)}%` }}
                    className={cx(
                      'block rounded-lg',
                      hot ? 'bg-gradient-to-t from-blue to-cyan' : 'bg-[repeating-linear-gradient(135deg,rgb(0_180_216/0.4)_0_2px,transparent_2px_6px)] ring-1 ring-inset ring-cyan/25',
                    )}
                  />
                  <span className="mt-1.5 text-center text-[10px] text-fg-3">{WEEKDAY[day.getDay()]}</span>
                </li>
              )
            })}
          </ul>
        )}
      </div>
    </Card>
  )
}

/* ---------------------------------------------------------------- trung tâm điều hành */

function CommandCard({ s, className }: { s: Stats | null; className?: string }) {
  return (
    <div className={cx('relative rounded-[16px] p-px', className)}>
      <div aria-hidden className="absolute inset-0 rounded-[16px] bg-gradient-to-br from-sky via-cyan to-blue opacity-80" />
      <div aria-hidden className="absolute -inset-1 rounded-3xl bg-gradient-to-br from-sky/30 via-cyan/25 to-blue/35 blur-xl" />
      <div className="relative flex h-full min-h-[320px] flex-col items-center overflow-hidden rounded-[15px] bg-[#05081f] px-6 pt-7 text-center">
        <div aria-hidden className="absolute inset-0 bg-[linear-gradient(rgb(255_255_255/0.04)_1px,transparent_1px),linear-gradient(90deg,rgb(255_255_255/0.04)_1px,transparent_1px)] bg-[size:44px_44px] [mask-image:radial-gradient(ellipse_at_center,black_30%,transparent_75%)]" />
        <p className="relative bg-gradient-to-r from-mist via-sky to-cyan bg-clip-text text-3xl font-semibold tracking-tight text-transparent sm:text-4xl">Trung tâm điều hành</p>
        <p className="relative mt-2 text-sm text-fg-2">
          {s ? `${num(s.customers.activePlan)} khách đang có gói, ${num(s.pendingOrders)} đơn chờ thanh toán` : 'Đang tải số liệu'}
        </p>
        <div className="relative mt-4 flex flex-wrap justify-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5 text-xs text-fg ring-1 ring-white/15 backdrop-blur">
            <span className={cx('h-1.5 w-1.5 rounded-full', s ? 'bg-success' : 'bg-danger')} aria-hidden />
            {s ? `API chạy ${uptime(s.system.uptime)}` : 'API chưa phản hồi'}
          </span>
          {s && s.system.heapMb > 0 && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5 text-xs text-fg ring-1 ring-white/15 backdrop-blur">
              <Cpu size={14} /> Heap {num(s.system.heapMb)} MB
            </span>
          )}
          <Link to="/quan-tri/doanh-thu" className="group inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5 text-xs font-medium text-fg ring-1 ring-white/15 backdrop-blur transition-colors hover:bg-white/15">
            <ChartBar size={14} /> Xem doanh thu
            <ArrowUpRight size={14} className="transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
          </Link>
        </div>
        <div aria-hidden className="relative mt-auto h-40 w-full max-w-sm translate-y-8 sm:h-48">
          <div className="absolute inset-x-10 bottom-0 h-24 rounded-full bg-blue/60 blur-3xl" />
          <div className="absolute left-1/2 top-2 h-44 w-44 -translate-x-1/2 sm:h-52 sm:w-52">
            <div className="h-full w-full animate-[spin_24s_linear_infinite] rounded-[42%_58%_55%_45%/48%_42%_58%_52%] bg-[conic-gradient(from_200deg,#03045e,#0077b6,#00b4d8,#90e0ef,#00b4d8,#03045e)] motion-reduce:animate-none" />
            <div className="absolute inset-0 rounded-[42%_58%_55%_45%/48%_42%_58%_52%] bg-[repeating-linear-gradient(100deg,rgb(0_0_0/0.22)_0_3px,transparent_3px_11px)] mix-blend-multiply" />
            <div className="absolute inset-[18%] rounded-full bg-[radial-gradient(circle_at_35%_30%,rgb(255_255_255/0.5),transparent_60%)]" />
          </div>
        </div>
      </div>
    </div>
  )
}

/* ---------------------------------------------------------------- cần xử lý */

type Todo = { key: string; icon: Icon; title: string; meta: string; to: string; tone: 'danger' | 'info' | 'neutral' }
const TONE: Record<Todo['tone'], string> = {
  danger: 'bg-[rgb(229_72_77/0.15)] text-danger',
  info: 'bg-accent-soft text-accent',
  neutral: 'bg-surface-3 text-fg-2',
}

function AgendaCard({ items, total, className }: { items: Todo[] | null; total: number; className?: string }) {
  return (
    <Card className={cx('flex flex-col', className)}>
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold">Cần xử lý</h2>
        <span className={cx('tabular-nums rounded-full px-2 py-0.5 text-xs ring-1', total > 0 ? 'bg-accent-soft text-accent ring-accent/30' : 'text-fg-3 ring-line')}>{total} việc</span>
      </div>
      <ul className="mt-4 flex flex-1 flex-col gap-2.5">
        {!items ? [0, 1, 2].map((i) => <Skeleton key={i} className="h-[68px] w-full rounded-xl" />) : items.length === 0 ? (
          <li className="flex flex-1 flex-col items-center justify-center gap-2 rounded-xl bg-surface-2/60 px-4 py-8 text-center ring-1 ring-line">
            <CheckCircle size={24} className="text-success" />
            <p className="text-sm text-fg-2">Không còn mục nào tồn đọng.</p>
          </li>
        ) : items.map((it) => (
          <li key={it.key}>
            <Link to={it.to} className="group flex items-start gap-3 rounded-xl bg-surface-2/70 p-3 ring-1 ring-line transition-colors hover:bg-surface-2 hover:ring-accent/40">
              <span className={cx('flex h-8 w-8 shrink-0 items-center justify-center rounded-lg', TONE[it.tone])}><it.icon size={16} /></span>
              <span className="min-w-0 flex-1">
                <span className="line-clamp-1 text-sm font-medium">{it.title}</span>
                <span className="mt-0.5 line-clamp-1 text-xs text-fg-3">{it.meta}</span>
              </span>
              <ArrowRight size={14} className="mt-1 shrink-0 text-fg-3 transition-transform group-hover:translate-x-0.5" />
            </Link>
          </li>
        ))}
      </ul>
      <Link to="/quan-tri/don-hang" className="mt-3 inline-flex h-9 items-center justify-center gap-1.5 rounded-xl bg-accent text-xs font-semibold text-accent-fg transition-colors hover:bg-accent-hover">
        <ShieldCheck size={14} /> Mở danh sách đơn hàng
      </Link>
    </Card>
  )
}

/* ---------------------------------------------------------------- ô số */

function TrendText({ t, unit }: { t: { cur: number; pct: number | null }; unit: string }) {
  if (t.pct === null) return <><span className="font-medium text-fg">{t.cur}</span> {unit} trong 7 ngày</>
  const up = t.pct >= 0
  return <><span className={cx('tabular-nums font-medium', up ? 'text-success' : 'text-danger')}>{up ? '+' : ''}{t.pct}%</span> so với 7 ngày trước</>
}

function StatTile({ icon: I, label, to, value, note }: { icon: Icon; label: string; to: string; value: string | null; note: ReactNode }) {
  return (
    <Link to={to} className="group flex flex-col rounded-[16px] bg-surface p-4 ring-1 ring-line transition-colors hover:ring-accent/40">
      <div className="flex items-center justify-between gap-2">
        <span className="flex min-w-0 items-center gap-2 text-sm font-medium">
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-surface-2 text-accent ring-1 ring-line"><I size={14} /></span>
          <span className="truncate">{label}</span>
        </span>
        <ArrowUpRight size={16} className="shrink-0 text-fg-3 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-fg" />
      </div>
      {value === null ? <Skeleton className="mt-4 h-8 w-20" /> : <p className="tabular-nums mt-4 truncate text-3xl font-semibold tracking-tight">{value}</p>}
      <p className="mt-1 truncate text-xs text-fg-3">{note}</p>
    </Link>
  )
}

/* ---------------------------------------------------------------- bản đồ nhiệt */

const LEVELS = [
  { label: 'Không có', cls: 'bg-surface-2 ring-1 ring-inset ring-line' },
  { label: 'Thấp', cls: 'bg-cyan/25' },
  { label: 'Vừa', cls: 'bg-cyan/50' },
  { label: 'Cao', cls: 'bg-cyan/75' },
  { label: 'Cao nhất', cls: 'bg-gradient-to-br from-sky to-blue' },
]

/** Hai tuần hoạt động mỗi luồng; mỗi hàng tô theo ngày cao nhất của chính nó. */
function ActivityHeatmap({ s, className }: { s: Stats | null; className?: string }) {
  const days = (s?.days ?? []).slice(-14)
  const rows: { label: string; fmt: (n: number) => string; pick: (d: Day) => number }[] = [
    { label: 'Khách mới', fmt: (n) => `${n} khách`, pick: (d) => d.users },
    { label: 'Đơn hàng', fmt: (n) => `${n} đơn`, pick: (d) => d.orders },
    { label: 'Doanh thu', fmt: vnd, pick: (d) => d.revenue },
  ]
  const level = (n: number, max: number) => (n === 0 ? 0 : max <= 1 ? 4 : Math.min(4, Math.ceil((n / max) * 4)))
  return (
    <Card className={className}>
      <CardHeader icon={ChartBar} title="Hoạt động 14 ngày qua" to="/quan-tri/doanh-thu" linkLabel="Doanh thu" />
      <ul className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-xs text-fg-3" aria-label="Chú thích">
        {LEVELS.slice(1).map((l) => <li key={l.label} className="inline-flex items-center gap-1.5"><span className={cx('h-2.5 w-2.5 rounded-full', l.cls)} aria-hidden />{l.label}</li>)}
      </ul>
      {!s ? <Skeleton className="mt-4 h-36 w-full" /> : (
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[480px] table-fixed border-separate border-spacing-1.5">
            <caption className="sr-only">Số liệu mới mỗi ngày trong 14 ngày qua</caption>
            <colgroup><col className="w-24" /></colgroup>
            <tbody>
              {rows.map((r) => {
                const max = Math.max(...days.map(r.pick))
                return (
                  <tr key={r.label}>
                    <th scope="row" className="whitespace-nowrap pr-2 text-left text-xs font-normal text-fg-3">{r.label}</th>
                    {days.map((d) => (
                      <td key={d.date} className="p-0">
                        <span title={`${dt(d.date)}: ${r.fmt(r.pick(d))}`} className={cx('block h-7 rounded-md', LEVELS[level(r.pick(d), max)].cls)}>
                          <span className="sr-only">{dt(d.date)}: {r.fmt(r.pick(d))}</span>
                        </span>
                      </td>
                    ))}
                  </tr>
                )
              })}
            </tbody>
            <tfoot>
              <tr><td />{days.map((d) => <td key={d.date} className="tabular-nums pt-1 text-center text-[10px] text-fg-3">{asDate(d.date).getDate()}</td>)}</tr>
            </tfoot>
          </table>
        </div>
      )}
    </Card>
  )
}

/* ---------------------------------------------------------------- trang */

export function OverviewPage() {
  const { user } = useUser()
  const [s, setS] = useState<Stats | null>(null)
  const [loading, setLoading] = useState(true)
  const [err, setErr] = useState('')

  const load = useCallback(() => {
    setLoading(true)
    adminApi.stats().then((v) => { setS(v); setErr('') }).catch((e: Error) => setErr(e.message)).finally(() => setLoading(false))
  }, [])
  useEffect(load, [load])

  const isSuper = user?.role === 'SUPERADMIN'
  const today = new Date().toLocaleDateString('vi-VN', { weekday: 'long', day: '2-digit', month: '2-digit', year: 'numeric' })
  const now = Date.now()

  const todo: Todo[] | null = s && [
    ...s.shortOrders.map((o) => ({ key: 'o' + o.code, icon: Receipt, title: `Đơn ${o.code} chuyển thiếu`, meta: `${o.user.username}, ${o.note ?? ''}`, to: '/quan-tri/don-hang', tone: 'danger' as const })),
    ...s.openTasks.filter((t) => t.dueAt && new Date(t.dueAt).getTime() < now).map((t) => ({ key: 't' + t.id, icon: CheckSquare, title: t.title, meta: `Trễ hạn ${dt(t.dueAt)}, ${t.user?.fullName || t.user?.username || ''}`, to: '/quan-tri/viec-can-lam', tone: 'danger' as const })),
    ...s.expiring.map((u) => ({ key: 'e' + u.id, icon: CalendarX, title: `${u.fullName || u.username} sắp hết gói ${planName(u.planCode)}`, meta: `Hết hạn ${dt(u.planExpiresAt)}`, to: `/quan-tri/khach-hang?id=${u.id}`, tone: 'info' as const })),
    ...s.openTasks.filter((t) => !t.dueAt || new Date(t.dueAt).getTime() >= now).map((t) => ({ key: 't' + t.id, icon: CheckSquare, title: t.title, meta: `${t.user?.fullName || t.user?.username || ''}${t.dueAt ? `, hạn ${dt(t.dueAt)}` : ''}`, to: '/quan-tri/viec-can-lam', tone: 'neutral' as const })),
  ]
  const orderTrend = s && weekTrend(s.days, (d) => d.orders)

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-surface-2 px-2.5 py-1 text-xs font-medium text-fg-2 ring-1 ring-line">
            {isSuper ? <Crown size={14} className="text-accent" /> : <ShieldCheck size={14} className="text-accent" />}
            {isSuper ? 'Super Admin' : 'Quản trị viên'}
          </span>
          <h1 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">
            <span className="text-fg-3">Chào{user?.name ? `, ${user.name}` : ''}!</span><br />Hôm nay cần xử lý gì?
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-full bg-surface px-3.5 py-2 text-sm capitalize text-fg-2 ring-1 ring-line">{today}</span>
          <button type="button" onClick={load} disabled={loading} className="inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-sm text-fg ring-1 ring-line hover:bg-surface-2 disabled:opacity-60">
            <ArrowClockwise size={15} className={cx(loading && 'animate-spin motion-reduce:animate-none')} /> {loading ? 'Đang tải' : 'Làm mới'}
          </button>
        </div>
      </div>

      {err && (
        <div className="flex items-center justify-between gap-3 rounded-[16px] bg-[rgb(229_72_77/0.1)] px-5 py-4 text-sm text-danger ring-1 ring-danger/30">
          <span>Không tải được số liệu tổng quan: {err}</span>
          <button type="button" onClick={load} className="font-medium underline">Thử lại</button>
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-12">
        <CustomersCard s={s} className="xl:col-span-4" />
        <CommandCard s={s} className="md:order-first md:col-span-2 xl:order-none xl:col-span-5" />
        <AgendaCard items={todo && todo.slice(0, 3)} total={todo?.length ?? 0} className="xl:col-span-3" />

        <div className="grid grid-cols-2 gap-4 md:col-span-2 xl:col-span-5">
          <StatTile icon={Receipt} label="Đơn hàng" to="/quan-tri/don-hang" value={orderTrend ? num(orderTrend.cur) : null}
            note={orderTrend ? <TrendText t={orderTrend} unit="đơn" /> : ''} />
          <StatTile icon={Tag} label="Đang có gói" to="/quan-tri/khach-hang" value={s ? num(s.customers.activePlan) : null}
            note={s ? `${s.customers.total ? Math.round((s.customers.activePlan / s.customers.total) * 100) : 0}% khách hàng` : ''} />
          <StatTile icon={CurrencyCircleDollar} label="Doanh thu tháng" to="/quan-tri/doanh-thu" value={s ? vnd(s.monthRevenue) : null}
            note={s ? `Tổng ${vnd(s.totalRevenue)}` : ''} />
          <StatTile icon={CheckSquare} label="Việc đang mở" to="/quan-tri/viec-can-lam" value={s ? num(s.openTasks.length) : null}
            note={s ? (s.customers.locked ? `${s.customers.locked} tài khoản đang khoá` : 'Không có tài khoản bị khoá') : ''} />
        </div>

        <ActivityHeatmap s={s} className="md:col-span-2 xl:col-span-7" />
      </div>
    </div>
  )
}
