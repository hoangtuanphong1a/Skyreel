import { Copy, MagnifyingGlass, Plus } from '@phosphor-icons/react'
import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { useSearchParams } from 'react-router'
import { ApiError, type PageMeta } from '../api/http'
import { PLANS, PLAN_ORDER } from '../api/plans'
import type { PaidPlanId } from '../api/types'
import { Button } from '../ui/Button'
import { Dialog } from '../ui/Dialog'
import { Dropdown } from '../ui/Dropdown'
import { Field } from '../ui/Field'
import { toast } from '../ui/Toast'
import { adminApi, tempPassword, type AdminUser, type UserStatus } from './api'
import { CustomerDrawer } from './CustomerDrawer'
import { Empty, PageHeader, Panel, PlanPill, StatusPill, Table, TagChip, dt, dtt, vnd } from './ui'

type StatusFilter = 'all' | UserStatus
const LIMIT = 20

function CreateDialog({ open, onClose, onCreated }: { open: boolean; onClose: () => void; onCreated: (id: number) => void }) {
  const blank = () => ({ fullName: '', username: '', phone: '', password: tempPassword(), plan: 'none' as PaidPlanId | 'none' })
  const [f, setF] = useState(blank)
  const [err, setErr] = useState('')
  const [done, setDone] = useState<{ id: number; username: string; password: string } | null>(null)
  const [busy, setBusy] = useState(false)

  const close = () => { setF(blank()); setErr(''); setDone(null); onClose() }
  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (!/^[a-zA-Z0-9._-]{3,40}$/.test(f.username)) { setErr('Tên đăng nhập 3 đến 40 ký tự, chỉ chữ không dấu, số, dấu chấm, gạch dưới'); return }
    setBusy(true); setErr('')
    try {
      const u = await adminApi.createUser({ fullName: f.fullName.trim() || undefined, username: f.username.trim(), phone: f.phone.trim() || undefined, password: f.password })
      if (f.plan !== 'none') await adminApi.grant(u.id, { planCode: f.plan, note: 'Cấp khi tạo tài khoản' })
      setDone({ id: u.id, username: u.username, password: f.password })
    } catch (e2) { setErr(e2 instanceof ApiError ? e2.message : 'Có lỗi, thử lại') } finally { setBusy(false) }
  }
  const creds = done ? `Tên đăng nhập: ${done.username}\nMật khẩu: ${done.password}\nĐăng nhập tại: ${location.origin}/dang-nhap` : ''

  return (
    <Dialog open={open} onClose={close} title={done ? 'Đã tạo tài khoản' : 'Tạo tài khoản khách'}
      footer={done
        ? <><Button variant="ghost" onClick={close}>Đóng</Button><Button onClick={() => { onCreated(done.id); close() }}>Mở hồ sơ</Button></>
        : <><Button variant="ghost" onClick={close}>Huỷ</Button><Button type="submit" form="create-user" disabled={busy}>Tạo tài khoản</Button></>}
    >
      {done ? (
        <div className="flex flex-col gap-3 text-sm">
          <p className="text-fg-2">Gửi thông tin này cho khách qua Zalo. Mật khẩu chỉ hiện một lần.</p>
          <pre className="num whitespace-pre-wrap rounded-ctl bg-surface-2 p-3 text-[13px] ring-1 ring-line">{creds}</pre>
          <Button variant="ghost" size="sm" className="self-start" onClick={() => { void navigator.clipboard?.writeText(creds); toast('Đã chép', 'success') }}><Copy size={14} /> Chép để gửi Zalo</Button>
        </div>
      ) : (
        <form id="create-user" onSubmit={submit} className="grid gap-3 sm:grid-cols-2" noValidate>
          <Field label="Họ tên" value={f.fullName} onChange={(e) => setF({ ...f, fullName: e.target.value })} />
          <Field label="Số điện thoại / Zalo" inputMode="tel" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} />
          <Field label="Tên đăng nhập" autoCapitalize="none" spellCheck={false} value={f.username} onChange={(e) => setF({ ...f, username: e.target.value.trim() })} error={err || undefined} />
          <Field label="Mật khẩu tạm" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} hint="Tự tạo, có thể sửa" />
          <div className="sm:col-span-2">
            <Dropdown<PaidPlanId | 'none'> label="Tặng gói khi tạo" showLabel value={f.plan} onChange={(v) => setF({ ...f, plan: v })}
              options={[{ value: 'none', label: 'Không tặng, khách tự mua' }, ...PLAN_ORDER.map((p) => ({ value: p, label: `Gói ${PLANS[p].name}`, hint: vnd(PLANS[p].priceVnd) }))]} />
          </div>
        </form>
      )}
    </Dialog>
  )
}

export function CustomersPage() {
  const [params, setParams] = useSearchParams()
  const [rows, setRows] = useState<AdminUser[] | null>(null)
  const [meta, setMeta] = useState<PageMeta | null>(null)
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState<StatusFilter>('all')
  const [page, setPage] = useState(1)
  const [creating, setCreating] = useState(false)
  const openId = Number(params.get('id')) || null

  const load = useCallback(() => {
    adminApi.users({ page, limit: LIMIT, search: search.trim() || undefined, status: status === 'all' ? undefined : status, role: 'USER' })
      .then((r) => { setRows(r.data); setMeta(r.meta) })
      .catch((e: Error) => toast(e.message, 'error'))
  }, [page, search, status])

  useEffect(() => { const t = setTimeout(load, 250); return () => clearTimeout(t) }, [load])

  const open = (id: number | null) => setParams(id ? { id: String(id) } : {}, { replace: true })

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Khách hàng"
        description="Tạo tài khoản cho khách liên hệ qua Zalo, cấp hoặc gia hạn gói, gắn thẻ và ghi việc cần làm."
        actions={<Button onClick={() => setCreating(true)}><Plus size={16} weight="bold" /> Tạo tài khoản</Button>}
      />

      <Panel pad={false} title={
        <span className="flex flex-wrap items-center gap-2">
          <span className="relative">
            <MagnifyingGlass size={15} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-fg-3" />
            <input value={search} onChange={(e) => { setSearch(e.target.value); setPage(1) }} placeholder="Tìm tên, tên đăng nhập, SĐT" aria-label="Tìm khách"
              className="h-8 w-64 rounded-ctl border border-line bg-surface-2 pl-8 pr-3 text-[13px] font-normal placeholder:text-fg-3 focus:border-accent focus:outline-none" />
          </span>
          <Dropdown<StatusFilter> size="sm" label="Trạng thái" value={status} onChange={(v) => { setStatus(v); setPage(1) }}
            options={[{ value: 'all', label: 'Mọi trạng thái' }, { value: 'ACTIVE', label: 'Hoạt động' }, { value: 'INACTIVE', label: 'Tạm khoá' }, { value: 'BANNED', label: 'Cấm' }]} />
        </span>
      } action={meta && <span className="text-xs text-fg-3">{meta.total} khách</span>}>
        {rows === null ? <Empty>Đang tải</Empty> : rows.length === 0 ? <Empty>Không có khách nào khớp.</Empty> : (
          <Table head={['Khách', 'Gói', 'Thẻ', 'Trạng thái', 'Đăng nhập gần nhất', 'Tạo lúc']}>
            {rows.map((u) => (
              <tr key={u.id} onClick={() => open(u.id)} className="cursor-pointer hover:bg-surface-2">
                <td className="px-4 py-3">
                  <button type="button" onClick={(e) => { e.stopPropagation(); open(u.id) }} className="text-left font-medium hover:text-accent focus-visible:outline-2 focus-visible:outline-accent">{u.fullName || u.username}</button>
                  <p className="text-xs text-fg-3">@{u.username}{u.phone ? `, ${u.phone}` : ''}</p>
                </td>
                <td className="px-4 py-3"><PlanPill code={u.planCode} exp={u.planExpiresAt} /></td>
                <td className="px-4 py-3"><div className="flex flex-wrap gap-1">{u.tags.map(({ tag }) => <TagChip key={tag.id} name={tag.name} color={tag.color} />)}</div></td>
                <td className="px-4 py-3"><StatusPill status={u.status} /></td>
                <td className="px-4 py-3 text-fg-2">{dtt(u.lastLoginAt)}</td>
                <td className="px-4 py-3 text-fg-2">{dt(u.createdAt)}</td>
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

      <CreateDialog open={creating} onClose={() => setCreating(false)} onCreated={(id) => { load(); open(id) }} />
      {openId && <CustomerDrawer id={openId} onClose={() => open(null)} onChanged={load} />}
    </div>
  )
}
