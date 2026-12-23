import { ArrowClockwise, ChartLineUp, CurrencyCircleDollar, DownloadSimple, Receipt, UsersThree } from '@phosphor-icons/react'
import type { Icon } from '@phosphor-icons/react'
import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import { ApiError, type PageMeta } from '../api/http'
import { refreshSettings, zaloLink } from '../api/settings'
import { cx } from '../lib/format'
import { Button } from '../ui/Button'
import { Dropdown } from '../ui/Dropdown'
import { Field } from '../ui/Field'
import { Skeleton } from '../ui/Skeleton'
import { QrSvg } from '../ui/ZaloContact'
import { toast } from '../ui/Toast'
import { adminApi, type AuditLog, type Revenue, type ServerPlan, type Settings } from './api'
import { Empty, PageHeader, Panel, Pill, Table, dtt, planName, vnd } from './ui'

const errMsg = (e: unknown) => (e instanceof ApiError ? e.message : 'Có lỗi, thử lại')
const RES = ['720p', '1080p', '4K'] as const

/* ---------------- Gói ---------------- */

const CLIENT_WORK = [
  { value: 'no', label: 'Không' },
  { value: 'yes', label: 'Có' },
  { value: 'multi', label: 'Nhiều thương hiệu' },
] as const

const toNum = (v: string) => Number(v.replace(/\D/g, '') || 0)
const fmtNum = (n: number) => (n ? n.toLocaleString('vi-VN') : '')
const unit = (u: string) => <span className="text-xs text-fg-3">{u}</span>
const storageLabel = (mb: number) => (mb >= 1000 ? `${(mb / 1000).toLocaleString('vi-VN', { maximumFractionDigits: 1 })} GB` : `${mb} MB`)
const durationLabel = (d: number) => (d <= 0 ? 'không thời hạn' : d === 1 ? '1 ngày' : d === 7 ? '1 tuần' : d === 30 ? '1 tháng' : d === 365 ? '1 năm' : `${d} ngày`)

/** Công tắc bật/tắt, thay cho ô tích. */
function Switch({ checked, onChange, label, hint }: { checked: boolean; onChange: (v: boolean) => void; label: string; hint?: string }) {
  return (
    <button
      type="button" role="switch" aria-checked={checked} onClick={() => onChange(!checked)}
      className="flex w-full items-center justify-between gap-4 rounded-xl bg-surface-2/60 px-4 py-3 text-left ring-1 ring-line transition-colors hover:bg-surface-2"
    >
      <span className="min-w-0">
        <span className="block text-sm font-medium">{label}</span>
        {hint && <span className="mt-0.5 block text-xs text-fg-3">{hint}</span>}
      </span>
      <span className={cx('relative h-6 w-11 shrink-0 rounded-full transition-colors', checked ? 'bg-accent' : 'bg-surface-3 ring-1 ring-inset ring-line')}>
        <span className={cx('absolute top-1 h-4 w-4 rounded-full bg-white shadow transition-transform', checked ? 'translate-x-6' : 'translate-x-1')} />
      </span>
    </button>
  )
}

/** Nhóm nút chọn một trong vài giá trị. */
function Segmented<T extends string>({ value, options, onChange, label }: { value: T; options: readonly { value: T; label: string }[]; onChange: (v: T) => void; label: string }) {
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex rounded-xl bg-surface-2/60 p-1 ring-1 ring-line">
      {options.map((o) => (
        <button
          key={o.value} type="button" role="radio" aria-checked={value === o.value} onClick={() => onChange(o.value)}
          className={cx('h-8 rounded-lg px-3.5 text-[13px] font-medium transition-colors', value === o.value ? 'bg-accent text-accent-fg' : 'text-fg-2 hover:text-fg')}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}

function Section({ title, desc, children }: { title: string; desc?: string; children: React.ReactNode }) {
  return (
    <section className="grid gap-4 border-t border-line px-5 py-5 first:border-t-0 md:grid-cols-[200px_1fr] md:gap-8">
      <div>
        <h3 className="text-sm font-semibold">{title}</h3>
        {desc && <p className="mt-1 text-xs leading-relaxed text-fg-3">{desc}</p>}
      </div>
      <div className="min-w-0">{children}</div>
    </section>
  )
}

/** Thẻ gói ở cột trái: tên, giá, thời hạn, trạng thái. */
function PlanPick({ p, active, dirty, onClick }: { p: ServerPlan; active: boolean; dirty: boolean; onClick: () => void }) {
  return (
    <button
      type="button" onClick={onClick} aria-pressed={active}
      className={cx(
        'w-full min-w-0 rounded-[16px] p-4 text-left transition-colors',
        active ? 'bg-surface ring-[1.5px] ring-accent shadow-[0_0_24px_-8px_var(--accent)]' : 'bg-surface ring-1 ring-line hover:ring-line-strong',
      )}
    >
      <span className="flex items-center justify-between gap-2">
        <span className="text-sm font-semibold">Gói {p.name}</span>
        <span className="flex items-center gap-1.5">
          {dirty && <span className="h-1.5 w-1.5 rounded-full bg-accent" aria-label="Chưa lưu" />}
          {!p.active ? <Pill tone="danger">Đang ẩn</Pill> : p.highlight ? <Pill tone="accent">Nổi bật</Pill> : null}
        </span>
      </span>
      <span className="mt-2 flex flex-wrap items-baseline gap-x-1.5">
        <span className="text-lg font-bold tabular-nums tracking-tight sm:text-xl">{vnd(p.priceVnd)}</span>
        <span className="whitespace-nowrap text-xs text-fg-3">/ {durationLabel(p.durationDays)}</span>
      </span>
      {p.compareVnd && p.compareVnd > p.priceVnd && (
        <span className="mt-0.5 block text-xs text-fg-3"><s>{vnd(p.compareVnd)}</s> <span className="text-success">-{Math.round((1 - p.priceVnd / p.compareVnd) * 100)}%</span></span>
      )}
    </button>
  )
}

export function PlansAdminPage() {
  const [plans, setPlans] = useState<ServerPlan[] | null>(null)
  const [drafts, setDrafts] = useState<Record<string, ServerPlan>>({})
  const [sel, setSel] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const load = useCallback(() => {
    adminApi.plans().then((list) => { setPlans(list); setSel((s) => s ?? list[0]?.code ?? null) }).catch((e) => toast(errMsg(e), 'error'))
  }, [])
  useEffect(load, [load])

  const saved = plans?.find((x) => x.code === sel) ?? null
  const p = sel ? drafts[sel] ?? saved : null
  const isDirty = (code: string) => { const d = drafts[code]; const o = plans?.find((x) => x.code === code); return !!d && !!o && JSON.stringify(d) !== JSON.stringify(o) }
  const set = <K extends keyof ServerPlan>(k: K, v: ServerPlan[K]) => { if (p) setDrafts((m) => ({ ...m, [p.code]: { ...p, [k]: v } })) }

  const save = async (e?: FormEvent) => {
    e?.preventDefault()
    if (!p) return
    setBusy(true)
    try {
      const { code, ...body } = p
      const updated = await adminApi.updatePlan(code, body)
      setPlans((list) => list && list.map((x) => (x.code === code ? { ...x, ...updated } : x)))
      setDrafts((m) => { const n = { ...m }; delete n[code]; return n })
      toast(`Đã lưu gói ${p.name}`, 'success')
    } catch (e2) { toast(errMsg(e2), 'error') } finally { setBusy(false) }
  }
  const reset = () => { if (p) setDrafts((m) => { const n = { ...m }; delete n[p.code]; return n }) }

  const perMonth = p && p.durationDays >= 30 ? Math.round((p.priceVnd / p.durationDays) * 30) : null
  const discount = p && p.compareVnd && p.compareVnd > p.priceVnd ? Math.round((1 - p.priceVnd / p.compareVnd) * 100) : null

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Gói" description="Sửa ở đây thì bảng giá và hạn mức đổi ngay cho khách. Khách đang dùng gói giữ nguyên ngày hết hạn." />
      {!plans || !p ? <Empty>Đang tải</Empty> : (
        <div className="grid gap-5 lg:grid-cols-[260px_1fr]">
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-1 lg:content-start">
            {plans.map((x) => <PlanPick key={x.code} p={drafts[x.code] ?? x} active={x.code === sel} dirty={isDirty(x.code)} onClick={() => setSel(x.code)} />)}
          </div>

          <form onSubmit={save} className="min-w-0 rounded-[16px] bg-surface ring-1 ring-line">
            <header className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-4">
              <div>
                <h2 className="text-base font-semibold">Gói {p.name}</h2>
                <p className="mt-0.5 text-xs text-fg-3">Mã gói <span className="font-mono">{p.code}</span></p>
              </div>
              <div className="flex items-center gap-2">
                {!p.active ? <Pill tone="danger">Đang ẩn khỏi bảng giá</Pill> : <Pill tone="success">Đang bán</Pill>}
              </div>
            </header>

            <Section title="Hiển thị" desc="Tên và câu mô tả hiện trên thẻ gói ở trang Bảng giá.">
              <div className="grid gap-3 sm:grid-cols-[1fr_2fr]">
                <Field label="Tên gói" value={p.name} onChange={(e) => set('name', e.target.value)} />
                <Field label="Mô tả ngắn" value={p.tagline ?? ''} onChange={(e) => set('tagline', e.target.value)} />
              </div>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                <Switch label="Đang bán" hint="Tắt thì gói ẩn khỏi Bảng giá" checked={p.active} onChange={(v) => set('active', v)} />
                <Switch label="Nổi bật" hint="Viền sáng, đặt giữa bảng giá" checked={p.highlight} onChange={(v) => set('highlight', v)} />
              </div>
            </Section>

            <Section title="Giá" desc="Giá gốc chỉ để gạch ngang so sánh, bỏ trống nếu không giảm giá.">
              <div className="grid gap-3 sm:grid-cols-3">
                <Field label="Giá bán" inputMode="numeric" value={fmtNum(p.priceVnd)} onChange={(e) => set('priceVnd', toNum(e.target.value))} suffix={unit('đ')} />
                <Field label="Giá gốc" inputMode="numeric" value={fmtNum(p.compareVnd ?? 0)} onChange={(e) => set('compareVnd', toNum(e.target.value) || null)} suffix={unit('đ')} />
                <Field label="Thời hạn" inputMode="numeric" value={String(p.durationDays)} onChange={(e) => set('durationDays', toNum(e.target.value))} suffix={unit('ngày')} />
              </div>
              <p className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-fg-2">
                <span>Khách trả <b className="tabular-nums text-fg">{vnd(p.priceVnd)}</b> cho {durationLabel(p.durationDays)}</span>
                {perMonth !== null && p.durationDays > 30 && <span>Quy ra <b className="tabular-nums text-fg">{vnd(perMonth)}</b> mỗi tháng</span>}
                {discount !== null && <span className="text-success">Giảm {discount}% so với giá gốc</span>}
              </p>
            </Section>

            <Section title="Hạn mức" desc="Giới hạn áp cho mỗi tài khoản trong thời hạn gói.">
              <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                <div className="flex flex-col gap-1.5">
                  <Field label="Số dự án" inputMode="numeric" disabled={p.maxProjects === null} value={p.maxProjects === null ? '' : String(p.maxProjects)} placeholder="Không giới hạn" onChange={(e) => set('maxProjects', toNum(e.target.value))} suffix={unit('dự án')} />
                  <label className="flex items-center gap-2 text-xs text-fg-2">
                    <input type="checkbox" checked={p.maxProjects === null} onChange={(e) => set('maxProjects', e.target.checked ? null : 5)} className="h-3.5 w-3.5 accent-[var(--accent)]" /> Không giới hạn
                  </label>
                </div>
                <Field label="Video dài tối đa" inputMode="numeric" value={String(p.maxSeconds)} onChange={(e) => set('maxSeconds', toNum(e.target.value))} suffix={unit('giây')} />
                <Field label="Clip AI mỗi tháng" inputMode="numeric" value={String(p.aiClips)} onChange={(e) => set('aiClips', toNum(e.target.value))} suffix={unit('clip')} />
                <Field label="Dung lượng" inputMode="numeric" value={String(p.storageMb)} onChange={(e) => set('storageMb', toNum(e.target.value))} suffix={unit('MB')} hint={`Bằng ${storageLabel(p.storageMb)}`} />
              </div>
            </Section>

            <Section title="Xuất video" desc="Chất lượng xuất và cách gắn thương hiệu lên video.">
              <p className="mb-2 text-sm font-medium">Độ phân giải</p>
              <div className="flex flex-wrap gap-2" role="group" aria-label="Độ phân giải xuất">
                {RES.map((r) => {
                  const on = p.resolutions.includes(r)
                  return (
                    <button
                      key={r} type="button" aria-pressed={on}
                      onClick={() => set('resolutions', on ? p.resolutions.filter((x) => x !== r) : RES.filter((x) => x === r || p.resolutions.includes(x)))}
                      className={cx('h-9 rounded-xl px-4 text-[13px] font-semibold tabular-nums ring-1 transition-colors', on ? 'bg-accent-soft text-accent ring-accent/50' : 'text-fg-2 ring-line hover:text-fg')}
                    >
                      {r}
                    </button>
                  )
                })}
              </div>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <Switch label="Gắn logo thương hiệu" hint="Khách đặt logo và màu riêng" checked={p.brand} onChange={(v) => set('brand', v)} />
                <Switch label="Có logo SkyReel" hint="Đóng dấu SkyReel ở góc video" checked={p.watermark} onChange={(v) => set('watermark', v)} />
              </div>
              <p className="mb-2 mt-4 text-sm font-medium">Làm video cho khách của khách</p>
              <Segmented label="Làm video cho khách" value={(CLIENT_WORK.some((o) => o.value === p.clientWork) ? p.clientWork : 'no') as (typeof CLIENT_WORK)[number]['value']} options={CLIENT_WORK} onChange={(v) => set('clientWork', v)} />
            </Section>

            <footer className={cx('sticky bottom-0 flex items-center justify-between gap-3 rounded-b-[16px] border-t border-line bg-surface/95 px-5 py-3 backdrop-blur', !isDirty(p.code) && 'text-fg-3')}>
              <span className="text-xs">{isDirty(p.code) ? 'Có thay đổi chưa lưu' : 'Đã lưu hết thay đổi'}</span>
              <div className="flex gap-2">
                <Button variant="ghost" size="sm" onClick={reset} disabled={!isDirty(p.code) || busy}>Huỷ thay đổi</Button>
                <Button type="submit" size="sm" disabled={!isDirty(p.code) || busy}>{busy ? 'Đang lưu' : 'Lưu gói'}</Button>
              </div>
            </footer>
          </form>
        </div>
      )}
    </div>
  )
}

/* ---------------- Doanh thu ---------------- */

type Range = 30 | 90 | 365
const RANGES = [
  { value: '30', label: '30 ngày' },
  { value: '90', label: '90 ngày' },
  { value: '365', label: '12 tháng' },
] as const

const shortVnd = (n: number) => (n >= 1e9 ? `${(n / 1e9).toLocaleString('vi-VN', { maximumFractionDigits: 1 })} tỷ` : n >= 1e6 ? `${(n / 1e6).toLocaleString('vi-VN', { maximumFractionDigits: 1 })} tr` : n >= 1e3 ? `${Math.round(n / 1e3)}k` : String(n))
const bucketLabel = (start: string, bucket: Revenue['bucket']) => {
  if (bucket === 'month') { const [y, m] = start.split('-'); return `T${Number(m)}/${y.slice(2)}` }
  const [, m, d] = start.split('-'); return `${d}/${m}`
}
const pctChange = (cur: number, prev: number) => (prev > 0 ? Math.round(((cur - prev) / prev) * 100) : null)

function Delta({ cur, prev, range }: { cur: number; prev: number; range: string }) {
  const pct = pctChange(cur, prev)
  if (pct === null) return <>{cur > 0 ? `Kỳ trước chưa có, ${range} trước` : `Chưa có trong ${range}`}</>
  const up = pct >= 0
  return <><span className={cx('font-medium tabular-nums', up ? 'text-success' : 'text-danger')}>{up ? '+' : ''}{pct}%</span> so với {range} trước đó</>
}

function KpiCard({ icon: I, label, value, note }: { icon: Icon; label: string; value: string; note: React.ReactNode }) {
  return (
    <div className="rounded-[16px] bg-surface p-5 ring-1 ring-line">
      <div className="flex items-center gap-2 text-sm font-medium">
        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-surface-2 text-accent ring-1 ring-line"><I size={14} /></span>
        {label}
      </div>
      <p className="mt-4 truncate text-3xl font-semibold tabular-nums tracking-tight">{value}</p>
      <p className="mt-1 truncate text-xs text-fg-3">{note}</p>
    </div>
  )
}

/** Cột doanh thu theo mốc, có trục giá trị và nhãn khi rê chuột hoặc focus. */
function RevenueChart({ r }: { r: Revenue }) {
  const max = Math.max(1, ...r.series.map((s) => s.revenue))
  const top = (() => { const mag = 10 ** Math.floor(Math.log10(max)); return Math.ceil(max / mag) * mag })()
  const step = Math.max(1, Math.ceil(r.series.length / 10))
  return (
    <div className="flex gap-3">
      <div className="flex h-56 flex-col justify-between pb-6 text-right text-[11px] tabular-nums text-fg-3" aria-hidden>
        {[top, top / 2, 0].map((v) => <span key={v}>{shortVnd(v)}</span>)}
      </div>
      <div className="relative min-w-0 flex-1">
        <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 flex h-[calc(100%-24px)] flex-col justify-between">
          {[0, 1, 2].map((i) => <span key={i} className={cx('block border-t', i === 2 ? 'border-line' : 'border-dashed border-line/60')} />)}
        </div>
        <ul className="relative flex h-56 items-end gap-[3px] pb-6" aria-label="Doanh thu theo mốc thời gian">
          {r.series.map((s, i) => {
            const label = bucketLabel(s.start, r.bucket)
            return (
              <li key={s.start} tabIndex={0} aria-label={`${label}: ${vnd(s.revenue)}, ${s.count} lượt`} className="group relative flex h-full flex-1 flex-col justify-end outline-none">
                <span
                  className={cx('block w-full rounded-t-[4px] transition-colors', s.revenue ? 'bg-gradient-to-t from-blue to-cyan group-hover:from-cyan group-hover:to-sky group-focus-visible:to-sky' : 'bg-surface-3')}
                  style={{ height: s.revenue ? `${Math.max(3, (s.revenue / top) * 100)}%` : '2px' }}
                />
                <span className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-1 hidden -translate-x-1/2 whitespace-nowrap rounded-lg bg-surface-3 px-2.5 py-1.5 text-[11px] leading-tight shadow-pop ring-1 ring-line group-hover:block group-focus-visible:block">
                  <span className="block text-fg-3">{r.bucket === 'week' ? `Tuần từ ${label}` : label}</span>
                  <span className="block font-semibold tabular-nums">{vnd(s.revenue)}</span>
                  <span className="block text-fg-3">{s.count} lượt cấp gói</span>
                </span>
                <span className={cx('absolute -bottom-0 left-1/2 -translate-x-1/2 whitespace-nowrap text-[10px] tabular-nums text-fg-3', i % step !== 0 && 'invisible')}>{label}</span>
              </li>
            )
          })}
        </ul>
      </div>
    </div>
  )
}

function downloadCsv(name: string, rows: (string | number)[][]) {
  const csv = rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\r\n')
  const url = URL.createObjectURL(new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' }))
  const a = document.createElement('a'); a.href = url; a.download = name; a.click(); URL.revokeObjectURL(url)
}

export function RevenuePage() {
  const [days, setDays] = useState<Range>(30)
  const [r, setR] = useState<Revenue | null>(null)
  const [busy, setBusy] = useState(true)
  const load = useCallback(() => {
    setBusy(true)
    adminApi.revenue(days).then(setR).catch((e) => toast(errMsg(e), 'error')).finally(() => setBusy(false))
  }, [days])
  useEffect(load, [load])

  const range = RANGES.find((x) => x.value === String(days))!.label
  const planTotal = r ? r.byPlan.reduce((a, p) => a + p.revenue, 0) || 1 : 1
  const exportCsv = () => {
    if (!r) return
    const rows: (string | number)[][] = [['Mốc', 'Doanh thu (đ)', 'Lượt cấp gói'], ...r.series.map((s) => [bucketLabel(s.start, r.bucket), s.revenue, s.count])]
    rows.push([], ['Gói', 'Doanh thu (đ)', 'Lượt'], ...r.byPlan.map((p) => [planName(p.code), p.revenue, p.count]))
    downloadCsv(`doanh-thu-skyreel-${days}-ngay-${new Date().toISOString().slice(0, 10)}.csv`, rows)
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Doanh thu"
        description="Tiền thu từ các lần cấp gói (khách tự mua qua chuyển khoản hoặc admin cấp), so với kỳ trước cùng độ dài."
        actions={<>
          <Segmented label="Khoảng thời gian" value={String(days) as (typeof RANGES)[number]['value']} options={RANGES} onChange={(v) => setDays(Number(v) as Range)} />
          <button type="button" onClick={load} disabled={busy} aria-label="Tải lại số liệu" className="flex h-10 w-10 items-center justify-center rounded-xl text-fg-2 ring-1 ring-line hover:bg-surface-2 hover:text-fg disabled:opacity-60">
            <ArrowClockwise size={16} className={cx(busy && 'animate-spin motion-reduce:animate-none')} />
          </button>
          <Button variant="ghost" onClick={exportCsv} disabled={!r || busy}><DownloadSimple size={16} /> Xuất CSV</Button>
        </>}
      />

      {!r ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-[132px] rounded-[16px]" />)}</div>
      ) : (<>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <KpiCard icon={CurrencyCircleDollar} label="Doanh thu" value={vnd(r.total)} note={<Delta cur={r.total} prev={r.prevTotal} range={range} />} />
          <KpiCard icon={Receipt} label="Lượt cấp gói" value={r.count.toLocaleString('vi-VN')} note={<Delta cur={r.count} prev={r.prevCount} range={range} />} />
          <KpiCard icon={ChartLineUp} label="Trung bình mỗi lượt" value={vnd(r.count ? Math.round(r.total / r.count) : 0)} note={`Trong ${range}`} />
          <KpiCard icon={UsersThree} label="Khách đang có gói" value={r.activeSubscribers.toLocaleString('vi-VN')} note="Gói trả phí còn hạn hôm nay" />
        </div>

        <section className="rounded-[16px] bg-surface p-5 ring-1 ring-line md:p-6">
          <div className="mb-5 flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-base font-semibold">Doanh thu theo {r.bucket === 'day' ? 'ngày' : r.bucket === 'week' ? 'tuần' : 'tháng'}</h2>
            <p className="text-xs text-fg-3">Rê chuột lên cột để xem chi tiết</p>
          </div>
          {r.total === 0 ? <Empty>Chưa có doanh thu trong {range}.</Empty> : <RevenueChart r={r} />}
        </section>

        <div className="grid gap-5 xl:grid-cols-[1fr_1.5fr]">
          <section className="rounded-[16px] bg-surface p-5 ring-1 ring-line md:p-6">
            <h2 className="text-base font-semibold">Theo gói</h2>
            {r.byPlan.length === 0 ? <Empty>Chưa có lượt cấp gói.</Empty> : (
              <ul className="mt-5 flex flex-col gap-4">
                {r.byPlan.map((p) => {
                  const share = Math.round((p.revenue / planTotal) * 100)
                  return (
                    <li key={p.code}>
                      <div className="flex items-baseline justify-between gap-3 text-[13px]">
                        <span className="font-medium">Gói {planName(p.code)} <span className="font-normal text-fg-3">{p.count} lượt</span></span>
                        <span className="tabular-nums">{vnd(p.revenue)} <span className="text-fg-3">{share}%</span></span>
                      </div>
                      <span className="mt-2 block h-2 overflow-hidden rounded-full bg-surface-3"><span className="block h-full rounded-full bg-gradient-to-r from-blue to-cyan" style={{ width: `${share}%` }} /></span>
                    </li>
                  )
                })}
              </ul>
            )}
          </section>

          <section className="rounded-[16px] bg-surface ring-1 ring-line">
            <h2 className="px-5 pb-3 pt-5 text-base font-semibold md:px-6 md:pt-6">Giao dịch gần đây</h2>
            {r.recent.length === 0 ? <Empty>Chưa có giao dịch.</Empty> : (
              <Table head={['Khách', 'Gói', 'Số tiền', 'Lúc', 'Nguồn']} minWidth={560}>
                {r.recent.map((x) => (
                  <tr key={x.id}>
                    <td className="px-4 py-3"><Link to={`/quan-tri/khach-hang?id=${x.user.id}`} className="font-medium hover:text-accent">{x.user.fullName || x.user.username}</Link><p className="text-xs text-fg-3">@{x.user.username}</p></td>
                    <td className="px-4 py-3">{planName(x.planCode)}</td>
                    <td className="px-4 py-3 tabular-nums">{vnd(x.priceVnd)}</td>
                    <td className="whitespace-nowrap px-4 py-3 text-fg-2">{dtt(x.createdAt)}</td>
                    <td className="px-4 py-3 text-xs text-fg-3">{x.note?.startsWith('Đơn') || x.createdBy === 'webhook' ? 'Chuyển khoản' : x.createdBy ? `Cấp bởi ${x.createdBy}` : '-'}</td>
                  </tr>
                ))}
              </Table>
            )}
          </section>
        </div>
      </>)}
    </div>
  )
}

/* ---------------- Nhật ký ---------------- */

const ACTIONS: Record<string, { label: string; tone: 'neutral' | 'accent' | 'danger' | 'success' }> = {
  CREATE: { label: 'Tạo', tone: 'success' }, UPDATE: { label: 'Sửa', tone: 'accent' }, DELETE: { label: 'Xoá', tone: 'danger' },
  LOGIN: { label: 'Đăng nhập', tone: 'neutral' }, LOGIN_FAILED: { label: 'Đăng nhập lỗi', tone: 'danger' },
}

export function AuditPage() {
  const [rows, setRows] = useState<AuditLog[] | null>(null)
  const [meta, setMeta] = useState<PageMeta | null>(null)
  const [page, setPage] = useState(1)
  const [action, setAction] = useState('all')
  useEffect(() => {
    adminApi.audit({ page, limit: 30, action: action === 'all' ? undefined : action })
      .then((r) => { setRows(r.data); setMeta(r.meta) }).catch((e) => toast(errMsg(e), 'error'))
  }, [page, action])
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Nhật ký" description="Ai đã làm gì trong hệ thống: đăng nhập, tạo, sửa, xoá." />
      <Panel pad={false} title={
        <Dropdown<string> size="sm" label="Hành động" value={action} onChange={(v) => { setAction(v); setPage(1) }}
          options={[{ value: 'all', label: 'Mọi hành động' }, ...Object.entries(ACTIONS).map(([v, a]) => ({ value: v, label: a.label }))]} />
      } action={meta && <span className="text-xs text-fg-3">{meta.total} dòng</span>}>
        {rows === null ? <Empty>Đang tải</Empty> : rows.length === 0 ? <Empty>Chưa có nhật ký.</Empty> : (
          <Table head={['Lúc', 'Người làm', 'Hành động', 'Nội dung', 'Thiết bị']} minWidth={820}>
            {rows.map((l) => (
              <tr key={l.id}>
                <td className="whitespace-nowrap px-4 py-2.5 text-fg-2">{dtt(l.createdAt)}</td>
                <td className="px-4 py-2.5">{l.username ?? '-'}</td>
                <td className="px-4 py-2.5"><Pill tone={ACTIONS[l.action]?.tone ?? 'neutral'}>{ACTIONS[l.action]?.label ?? l.action}</Pill></td>
                <td className="px-4 py-2.5">{l.summary}</td>
                <td className="px-4 py-2.5 text-xs text-fg-3">{[l.device, l.ipAddress].filter(Boolean).join(', ') || '-'}</td>
              </tr>
            ))}
          </Table>
        )}
        {meta && meta.totalPages > 1 && (
          <div className="flex items-center justify-end gap-2 border-t border-line px-4 py-3 text-xs">
            <Button size="sm" variant="ghost" disabled={page <= 1} onClick={() => setPage(page - 1)}>Trước</Button>
            <span className="num text-fg-2">{page} / {meta.totalPages}</span>
            <Button size="sm" variant="ghost" disabled={page >= meta.totalPages} onClick={() => setPage(page + 1)}>Sau</Button>
          </div>
        )}
      </Panel>
    </div>
  )
}

/* ---------------- Cài đặt ---------------- */

const EMPTY: Settings = { siteName: '', email: '', phone: '', zaloUrl: '', zaloQrImage: null, facebookUrl: '', tiktokUrl: '', bankCode: '', bankAccount: '', bankHolder: '' }

export function SettingsPage() {
  const [s, setS] = useState<Settings>(EMPTY)
  const [loaded, setLoaded] = useState(false)
  const [busy, setBusy] = useState(false)
  useEffect(() => { adminApi.settings().then((v) => { setS({ ...EMPTY, ...v }); setLoaded(true) }).catch((e) => toast(errMsg(e), 'error')) }, [])
  const f = (k: keyof Settings) => ({ value: (s[k] as string | null) ?? '', onChange: (e: React.ChangeEvent<HTMLInputElement>) => setS({ ...s, [k]: e.target.value }) })

  const save = async (e: FormEvent) => {
    e.preventDefault(); setBusy(true)
    try {
      // Chỉ gửi các trường của form: GET trả kèm id/createdAt/updatedAt, server từ chối trường lạ.
      const pick = Object.fromEntries(Object.keys(EMPTY).map((k) => [k, s[k as keyof Settings]])) as unknown as Settings
      const body = { ...pick, bankCode: s.bankCode?.trim().toUpperCase() ?? '', bankHolder: s.bankHolder?.trim().toUpperCase() ?? '' }
      await adminApi.saveSettings(body); refreshSettings(); toast('Đã lưu cài đặt', 'success')
    } catch (e2) { toast(errMsg(e2), 'error') } finally { setBusy(false) }
  }

  const uploadQr = (file: File | undefined) => {
    if (!file) return
    if (file.size > 600 * 1024) { toast('Ảnh QR tối đa 600 KB', 'error'); return }
    const r = new FileReader()
    r.onload = () => setS((x) => ({ ...x, zaloQrImage: String(r.result) }))
    r.readAsDataURL(file)
  }

  const qrLink = zaloLink(s.zaloUrl || s.phone)
  if (!loaded) return <Empty>Đang tải</Empty>
  return (
    <form onSubmit={save} className="flex flex-col gap-6">
      <PageHeader title="Cấu hình" description="Liên hệ Zalo hiện ở trang đăng nhập, tài khoản nhận tiền hiện ở trang thanh toán." actions={<Button type="submit" disabled={busy}>Lưu cấu hình</Button>} />
      <Panel title="Liên hệ Zalo (trang đăng nhập)">
        <div className="grid gap-4 md:grid-cols-[1fr_auto]">
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Số điện thoại hiển thị" inputMode="tel" {...f('phone')} />
            <Field label="Link hoặc số Zalo" placeholder="0901234567 hoặc https://zalo.me/..." {...f('zaloUrl')} hint="Bỏ trống thì dùng số điện thoại" />
            <Field label="Tên trang" {...f('siteName')} />
            <Field label="Email" type="email" {...f('email')} />
          </div>
          <div className="flex flex-col items-center gap-2">
            <span className="text-sm font-medium">Ảnh QR Zalo</span>
            <div className={cx('flex h-36 w-36 items-center justify-center overflow-hidden rounded-ctl', s.zaloQrImage || qrLink ? 'bg-white p-1.5' : 'bg-surface-2 ring-1 ring-line')}>
              {s.zaloQrImage ? <img src={s.zaloQrImage} alt="QR Zalo đã tải" className="h-full w-full object-contain" />
                : qrLink ? <QrSvg text={qrLink} label="QR Zalo tự vẽ từ số" className="h-full w-full" />
                : <span className="px-3 text-center text-[11px] text-fg-3">Nhập số hoặc link Zalo, QR sẽ tự vẽ ở đây</span>}
            </div>
            <span className="max-w-36 text-center text-[11px] text-fg-3">{s.zaloQrImage ? 'Đang dùng ảnh tải lên' : qrLink ? 'Tự vẽ từ số Zalo, lưu để hiện ở trang đăng nhập' : ''}</span>
            <div className="flex gap-2">
              <label className="cursor-pointer text-xs font-medium text-accent hover:underline">
                Tải ảnh lên<input type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" onChange={(e) => uploadQr(e.target.files?.[0])} />
              </label>
              {s.zaloQrImage && <button type="button" onClick={() => setS({ ...s, zaloQrImage: null })} className="text-xs text-fg-3 hover:text-danger">Bỏ ảnh</button>}
            </div>
          </div>
        </div>
      </Panel>
      <Panel title="Tài khoản nhận tiền (trang thanh toán)">
        <div className="grid gap-3 sm:grid-cols-3">
          <Field label="Mã ngân hàng" placeholder="vd. MB, VCB, TCB, ACB" {...f('bankCode')} hint="Mã viết tắt theo chuẩn VietQR" />
          <Field label="Số tài khoản" inputMode="numeric" {...f('bankAccount')} />
          <Field label="Chủ tài khoản" placeholder="Viết hoa không dấu" {...f('bankHolder')} />
        </div>
        <p className="mt-3 text-xs text-fg-3">Khi khách mua gói, trang thanh toán vẽ mã QR VietQR từ ba ô này. Để gói mở tự động, nối webhook SePay hoặc Casso vào /api/v1/payments/webhook.</p>
      </Panel>
      <Panel title="Mạng xã hội">
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Facebook" placeholder="https://facebook.com/..." {...f('facebookUrl')} />
          <Field label="TikTok" placeholder="https://tiktok.com/@..." {...f('tiktokUrl')} />
        </div>
      </Panel>
    </form>
  )
}
