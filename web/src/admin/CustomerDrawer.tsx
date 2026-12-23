import { Copy, Key, LockSimple, LockSimpleOpen, Plus, Trash, X } from '@phosphor-icons/react'
import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { ApiError } from '../api/http'
import { PLANS, PLAN_ORDER } from '../api/plans'
import type { PaidPlanId } from '../api/types'
import { cx } from '../lib/format'
import { Button } from '../ui/Button'
import { Dropdown } from '../ui/Dropdown'
import { Field } from '../ui/Field'
import { toast } from '../ui/Toast'
import { adminApi, tempPassword, type AdminOrder, type AdminUser, type CrmTask, type Subscription, type Tag } from './api'
import { PALETTE, Pill, PlanPill, StatusPill, TagChip, dt, dtt, planName, vnd } from './ui'

const errMsg = (e: unknown) => (e instanceof ApiError ? e.message : 'Có lỗi, thử lại')

function Section({ title, children, action }: { title: string; children: React.ReactNode; action?: React.ReactNode }) {
  return (
    <section className="border-t border-line px-5 py-5">
      <div className="mb-3 flex items-center justify-between gap-2">
        <h3 className="text-xs font-semibold text-fg-2">{title}</h3>
        {action}
      </div>
      {children}
    </section>
  )
}

const ORDER_TONE = { PAID: 'success', PENDING: 'accent', CANCELLED: 'neutral', EXPIRED: 'neutral' } as const
const ORDER_LABEL = { PAID: 'Đã trả', PENDING: 'Chờ trả', CANCELLED: 'Đã huỷ', EXPIRED: 'Quá hạn' } as const

export function CustomerDrawer({ id, onClose, onChanged }: { id: number; onClose: () => void; onChanged: () => void }) {
  const [u, setU] = useState<AdminUser | null>(null)
  const [subs, setSubs] = useState<Subscription[]>([])
  const [orders, setOrders] = useState<AdminOrder[]>([])
  const [tasks, setTasks] = useState<CrmTask[]>([])
  const [allTags, setAllTags] = useState<Tag[]>([])
  const [form, setForm] = useState({ fullName: '', phone: '', email: '' })
  const [grant, setGrant] = useState<{ plan: PaidPlanId; periods: number; price: string; note: string }>({ plan: 'month', periods: 1, price: '', note: '' })
  const [newPw, setNewPw] = useState('')
  const [taskTitle, setTaskTitle] = useState('')
  const [taskDue, setTaskDue] = useState('')
  const [tagName, setTagName] = useState('')

  const load = useCallback(async () => {
    const [user, s, o, t, tags] = await Promise.all([adminApi.user(id), adminApi.subscriptions(id), adminApi.userOrders(id), adminApi.userTasks(id), adminApi.tags()])
    setU(user); setSubs(s); setOrders(o); setTasks(t); setAllTags(tags)
    setForm({ fullName: user.fullName ?? '', phone: user.phone ?? '', email: user.email ?? '' })
  }, [id])

  useEffect(() => { load().catch((e) => toast(errMsg(e), 'error')) }, [load])
  useEffect(() => {
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    document.addEventListener('keydown', esc)
    return () => document.removeEventListener('keydown', esc)
  }, [onClose])

  const run = async (fn: () => Promise<unknown>, ok: string) => {
    try { await fn(); toast(ok, 'success'); await load(); onChanged() } catch (e) { toast(errMsg(e), 'error') }
  }

  const saveInfo = (e: FormEvent) => {
    e.preventDefault()
    void run(() => adminApi.updateUser(id, { fullName: form.fullName.trim(), phone: form.phone.trim(), email: form.email.trim() || undefined }), 'Đã lưu thông tin')
  }

  const doGrant = () => {
    const price = grant.price.trim() === '' ? undefined : Number(grant.price.replace(/\D/g, ''))
    void run(() => adminApi.grant(id, { planCode: grant.plan, periods: grant.periods, priceVnd: price, note: grant.note.trim() || undefined }), 'Đã cấp gói')
    setGrant((g) => ({ ...g, price: '', note: '' }))
  }

  const tagIds = u?.tags.map((t) => t.tag.id) ?? []
  const setTags = (ids: number[]) => run(() => adminApi.setTags(id, ids), 'Đã lưu thẻ')

  const addTag = async () => {
    const name = tagName.trim()
    if (!name) return
    try {
      const exist = allTags.find((t) => t.name.toLowerCase() === name.toLowerCase())
      const tag = exist ?? await adminApi.createTag(name, PALETTE[allTags.length % PALETTE.length])
      setTagName('')
      if (!tagIds.includes(tag.id)) await setTags([...tagIds, tag.id])
    } catch (e) { toast(errMsg(e), 'error') }
  }

  const addTask = (e: FormEvent) => {
    e.preventDefault()
    if (!taskTitle.trim()) return
    const due = taskDue ? new Date(taskDue + 'T09:00:00').toISOString() : undefined
    void run(() => adminApi.createTask(id, taskTitle.trim(), due), 'Đã thêm việc')
    setTaskTitle(''); setTaskDue('')
  }

  const unusedTags = allTags.filter((t) => !tagIds.includes(t.id))
  const suggestPrice = PLANS[grant.plan].priceVnd * grant.periods

  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label="Chi tiết khách hàng">
      <button type="button" aria-label="Đóng" onClick={onClose} className="absolute inset-0 bg-[rgb(3_4_94/0.45)] backdrop-blur-[2px]" />
      <div className="relative flex h-full w-full max-w-[560px] flex-col overflow-y-auto bg-surface ring-1 ring-line">
        {!u ? <p className="p-6 text-sm text-fg-3">Đang tải</p> : (
          <>
            <header className="sticky top-0 z-10 flex items-start justify-between gap-3 border-b border-line bg-surface px-5 py-4">
              <div className="min-w-0">
                <p className="truncate text-lg font-semibold">{u.fullName || u.username}</p>
                <p className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-fg-3">@{u.username} <StatusPill status={u.status} /> <PlanPill code={u.planCode} exp={u.planExpiresAt} /></p>
              </div>
              <button type="button" onClick={onClose} aria-label="Đóng" className="rounded-ctl p-1.5 text-fg-3 hover:bg-surface-2 hover:text-fg"><X size={18} /></button>
            </header>

            <div className="flex flex-wrap gap-2 px-5 py-4">
              {u.status === 'ACTIVE'
                ? <Button size="sm" variant="ghost" onClick={() => run(() => adminApi.setStatus(id, 'INACTIVE'), 'Đã khoá tài khoản')}><LockSimple size={14} /> Khoá tài khoản</Button>
                : <Button size="sm" variant="ghost" onClick={() => run(() => adminApi.setStatus(id, 'ACTIVE'), 'Đã mở khoá')}><LockSimpleOpen size={14} /> Mở khoá</Button>}
              <Button size="sm" variant="ghost" onClick={async () => {
                const pw = tempPassword()
                try { await adminApi.updateUser(id, { password: pw }); setNewPw(pw) } catch (e) { toast(errMsg(e), 'error') }
              }}><Key size={14} /> Đặt lại mật khẩu</Button>
            </div>
            {newPw && (
              <div className="mx-5 mb-4 flex items-center justify-between gap-3 rounded-ctl bg-accent-soft p-3 text-xs">
                <span>Mật khẩu mới (chỉ hiện một lần): <b className="num text-sm">{newPw}</b></span>
                <button type="button" aria-label="Chép mật khẩu" onClick={() => { void navigator.clipboard?.writeText(newPw); toast('Đã chép', 'success') }} className="rounded-ctl p-1.5 hover:bg-surface-2"><Copy size={15} /></button>
              </div>
            )}

            <Section title="Gói">
              <div className="grid gap-3 sm:grid-cols-2">
                <Dropdown<PaidPlanId> label="Gói" showLabel value={grant.plan} onChange={(v) => setGrant((g) => ({ ...g, plan: v }))}
                  options={PLAN_ORDER.map((p) => ({ value: p, label: PLANS[p].name, hint: vnd(PLANS[p].priceVnd) }))} />
                <Dropdown<number> label="Số kỳ" showLabel value={grant.periods} onChange={(v) => setGrant((g) => ({ ...g, periods: v }))}
                  options={[1, 2, 3, 6, 12].map((n) => ({ value: n, label: `${n} x ${PLANS[grant.plan].durationDays} ngày` }))} />
                <Field label="Số tiền thực thu" inputMode="numeric" placeholder={vnd(suggestPrice)} value={grant.price} onChange={(e) => setGrant((g) => ({ ...g, price: e.target.value }))} hint="Bỏ trống = giá gói x số kỳ" />
                <Field label="Ghi chú" value={grant.note} onChange={(e) => setGrant((g) => ({ ...g, note: e.target.value }))} placeholder="vd. Chuyển khoản tay" />
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                <Button size="sm" onClick={doGrant}>{u.planCode === grant.plan && u.planExpiresAt && new Date(u.planExpiresAt) > new Date() ? 'Gia hạn' : 'Cấp gói'}</Button>
                {u.planExpiresAt && new Date(u.planExpiresAt) > new Date() && (
                  <Button size="sm" variant="subtle" onClick={() => { if (confirm('Dừng gói của khách ngay bây giờ?')) void run(() => adminApi.stopPlan(id), 'Đã dừng gói') }}>Dừng gói</Button>
                )}
              </div>
              {subs.length > 0 && (
                <ul className="mt-4 divide-y divide-line rounded-ctl ring-1 ring-line">
                  {subs.map((s) => (
                    <li key={s.id} className="flex items-center justify-between gap-3 px-3 py-2 text-xs">
                      <span><b className="font-medium text-fg">{planName(s.planCode)}</b> <span className="text-fg-3">{dt(s.startsAt)} đến {dt(s.endsAt)}</span>{s.note && <span className="text-fg-3"> · {s.note}</span>}</span>
                      <span className="num shrink-0 text-fg-2">{vnd(s.priceVnd)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </Section>

            <Section title="Thẻ">
              <div className="flex flex-wrap gap-1.5">
                {u.tags.length ? u.tags.map(({ tag }) => <TagChip key={tag.id} name={tag.name} color={tag.color} onRemove={() => setTags(tagIds.filter((x) => x !== tag.id))} />) : <span className="text-xs text-fg-3">Chưa gắn thẻ</span>}
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-1.5">
                {unusedTags.map((t) => (
                  <button key={t.id} type="button" onClick={() => setTags([...tagIds, t.id])} className="inline-flex h-6 items-center gap-1 rounded-full px-2 text-[11px] text-fg-2 ring-1 ring-dashed ring-line hover:text-fg">
                    <Plus size={11} /> {t.name}
                  </button>
                ))}
                <form onSubmit={(e) => { e.preventDefault(); void addTag() }} className="flex items-center gap-1">
                  <input value={tagName} onChange={(e) => setTagName(e.target.value)} placeholder="Thẻ mới" aria-label="Tên thẻ mới" className="h-6 w-28 rounded-full bg-surface-2 px-2.5 text-[11px] ring-1 ring-line placeholder:text-fg-3 focus:outline-none focus:ring-accent" />
                </form>
              </div>
            </Section>

            <Section title="Việc cần làm">
              <form onSubmit={addTask} className="flex flex-wrap gap-2">
                <input value={taskTitle} onChange={(e) => setTaskTitle(e.target.value)} placeholder="vd. Gọi nhắc gia hạn" aria-label="Việc cần làm" className="h-9 min-w-0 flex-1 rounded-ctl border border-line bg-surface px-3 text-sm placeholder:text-fg-3 focus:border-accent focus:outline-none" />
                <input type="date" value={taskDue} onChange={(e) => setTaskDue(e.target.value)} aria-label="Hạn" className="h-9 rounded-ctl border border-line bg-surface px-2 text-sm text-fg-2 focus:border-accent focus:outline-none [color-scheme:dark]" />
                <Button size="sm" type="submit" className="h-9">Thêm</Button>
              </form>
              <ul className="mt-3 flex flex-col gap-1">
                {tasks.map((t) => (
                  <li key={t.id} className="group flex items-center gap-2 rounded-ctl px-1 py-1.5 hover:bg-surface-2">
                    <input type="checkbox" checked={!!t.doneAt} onChange={(e) => run(() => adminApi.updateTask(t.id, { done: e.target.checked }), e.target.checked ? 'Đã xong' : 'Mở lại')} aria-label={`Xong: ${t.title}`} className="h-4 w-4 accent-[var(--accent)]" />
                    <span className={cx('flex-1 text-[13px]', t.doneAt && 'text-fg-3 line-through')}>{t.title}</span>
                    {t.dueAt && <span className={cx('text-[11px]', !t.doneAt && new Date(t.dueAt) < new Date() ? 'text-danger' : 'text-fg-3')}>{dt(t.dueAt)}</span>}
                    <button type="button" aria-label={`Xoá việc ${t.title}`} onClick={() => run(() => adminApi.deleteTask(t.id), 'Đã xoá')} className="rounded-ctl p-1 text-fg-3 opacity-0 hover:text-danger focus:opacity-100 group-hover:opacity-100"><Trash size={14} /></button>
                  </li>
                ))}
              </ul>
            </Section>

            <Section title="Đơn hàng">
              {orders.length ? (
                <ul className="divide-y divide-line rounded-ctl ring-1 ring-line">
                  {orders.map((o) => (
                    <li key={o.code} className="flex items-center justify-between gap-3 px-3 py-2 text-xs">
                      <span className="num font-medium">{o.code}</span>
                      <span className="text-fg-2">{planName(o.planCode)} x{o.periods}</span>
                      <span className="num">{vnd(o.amountVnd)}</span>
                      <Pill tone={ORDER_TONE[o.status]}>{ORDER_LABEL[o.status]}</Pill>
                      <span className="text-fg-3">{dtt(o.createdAt)}</span>
                    </li>
                  ))}
                </ul>
              ) : <p className="text-xs text-fg-3">Chưa có đơn</p>}
            </Section>

            <Section title="Thông tin">
              <form onSubmit={saveInfo} className="grid gap-3 sm:grid-cols-2">
                <Field label="Họ tên" value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} />
                <Field label="Số điện thoại" inputMode="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
                <Field label="Email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="sm:col-span-2" />
                <div className="flex items-center justify-between gap-3 sm:col-span-2">
                  <span className="text-xs text-fg-3">Tạo {dt(u.createdAt)}, đăng nhập gần nhất {dtt(u.lastLoginAt)}</span>
                  <Button size="sm" type="submit">Lưu</Button>
                </div>
              </form>
            </Section>
          </>
        )}
      </div>
    </div>
  )
}
