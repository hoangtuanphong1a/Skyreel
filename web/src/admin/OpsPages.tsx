import { Trash } from '@phosphor-icons/react'
import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router'
import { ApiError } from '../api/http'
import type { OrderStatus } from '../api/orders'
import { cx } from '../lib/format'
import { Button } from '../ui/Button'
import { Dropdown } from '../ui/Dropdown'
import { toast } from '../ui/Toast'
import { adminApi, type AdminOrder, type CrmTask } from './api'
import { Empty, PageHeader, Panel, Pill, Table, dt, dtt, planName, vnd } from './ui'

const errMsg = (e: unknown) => (e instanceof ApiError ? e.message : 'Có lỗi, thử lại')
const ORDER_TONE = { PAID: 'success', PENDING: 'accent', CANCELLED: 'neutral', EXPIRED: 'neutral' } as const
const ORDER_LABEL = { PAID: 'Đã trả', PENDING: 'Chờ trả', CANCELLED: 'Đã huỷ', EXPIRED: 'Quá hạn' } as const

export function OrdersPage() {
  const [status, setStatus] = useState<'all' | OrderStatus>('PENDING')
  const [rows, setRows] = useState<AdminOrder[] | null>(null)
  const load = useCallback(() => {
    adminApi.orders(status === 'all' ? undefined : status).then(setRows).catch((e) => toast(errMsg(e), 'error'))
  }, [status])
  useEffect(load, [load])

  const confirmPaid = async (o: AdminOrder) => {
    const ref = prompt(`Xác nhận đã nhận ${vnd(o.amountVnd)} cho đơn ${o.code}?\nNhập mã giao dịch ngân hàng (có thể bỏ trống):`, '')
    if (ref === null) return
    try { await adminApi.confirmOrder(o.code, ref.trim() || undefined); toast('Đã xác nhận, gói đã được cấp', 'success'); load() } catch (e) { toast(errMsg(e), 'error') }
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Đơn hàng" description="Đơn mua gói qua chuyển khoản. Đơn có webhook ngân hàng tự chuyển sang Đã trả; đơn chuyển tay hoặc sai nội dung thì bấm xác nhận." />
      <Panel pad={false} title={
        <Dropdown<'all' | OrderStatus> size="sm" label="Lọc trạng thái" value={status} onChange={setStatus}
          options={[{ value: 'PENDING', label: 'Chờ thanh toán' }, { value: 'PAID', label: 'Đã thanh toán' }, { value: 'EXPIRED', label: 'Quá hạn' }, { value: 'CANCELLED', label: 'Đã huỷ' }, { value: 'all', label: 'Tất cả' }]} />
      } action={rows && <span className="text-xs text-fg-3">{rows.length} đơn</span>}>
        {rows === null ? <Empty>Đang tải</Empty> : rows.length === 0 ? <Empty>Không có đơn.</Empty> : (
          <Table head={['Mã đơn', 'Khách', 'Gói', 'Số tiền', 'Trạng thái', 'Tạo lúc', 'Ghi chú', '']} minWidth={900}>
            {rows.map((o) => (
              <tr key={o.code}>
                <td className="num px-4 py-3 font-medium">{o.code}</td>
                <td className="px-4 py-3">{o.user ? <Link to={`/quan-tri/khach-hang?id=${o.user.id}`} className="hover:text-accent">{o.user.fullName || o.user.username}</Link> : '-'}</td>
                <td className="px-4 py-3">{planName(o.planCode)} x{o.periods}</td>
                <td className="num px-4 py-3">{vnd(o.amountVnd)}</td>
                <td className="px-4 py-3"><Pill tone={ORDER_TONE[o.status]}>{ORDER_LABEL[o.status]}</Pill>{o.paidVia && <p className="mt-1 text-[11px] text-fg-3">{o.paidVia === 'webhook' ? 'Tự động' : o.paidVia.replace('admin:', 'Xác nhận bởi ')}</p>}</td>
                <td className="px-4 py-3 text-fg-2">{dtt(o.createdAt)}</td>
                <td className={cx('max-w-[220px] px-4 py-3 text-xs', o.note?.startsWith('Chuyển thiếu') ? 'text-danger' : 'text-fg-3')}>{o.note ?? ''}</td>
                <td className="px-4 py-3 text-right">{o.status !== 'PAID' && <Button size="sm" variant="ghost" onClick={() => confirmPaid(o)}>Xác nhận đã trả</Button>}</td>
              </tr>
            ))}
          </Table>
        )}
      </Panel>
    </div>
  )
}

export function TasksPage() {
  const [open, setOpen] = useState(true)
  const [rows, setRows] = useState<CrmTask[] | null>(null)
  const load = useCallback(() => { adminApi.tasks(open).then(setRows).catch((e) => toast(errMsg(e), 'error')) }, [open])
  useEffect(load, [load])
  const act = async (fn: () => Promise<unknown>) => { try { await fn(); load() } catch (e) { toast(errMsg(e), 'error') } }
  const now = Date.now()

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Việc cần làm" description="Việc chăm sóc khách của cả đội. Thêm việc mới trong hồ sơ từng khách." />
      <Panel pad={false} title={
        <Dropdown<'open' | 'all'> size="sm" label="Lọc" value={open ? 'open' : 'all'} onChange={(v) => setOpen(v === 'open')}
          options={[{ value: 'open', label: 'Chưa xong' }, { value: 'all', label: 'Tất cả' }]} />
      } action={<span className="text-xs text-fg-3">Thêm việc trong hồ sơ từng khách</span>}>
        {rows === null ? <Empty>Đang tải</Empty> : rows.length === 0 ? <Empty>Không có việc nào.</Empty> : (
          <ul className="divide-y divide-line">
            {rows.map((t) => {
              const late = !t.doneAt && t.dueAt && new Date(t.dueAt).getTime() < now
              return (
                <li key={t.id} className="group flex items-center gap-3 px-5 py-3">
                  <input type="checkbox" checked={!!t.doneAt} onChange={(e) => act(() => adminApi.updateTask(t.id, { done: e.target.checked }))} aria-label={`Xong: ${t.title}`} className="h-4 w-4 accent-[var(--accent)]" />
                  <div className="min-w-0 flex-1">
                    <p className={cx('text-[13px] font-medium', t.doneAt && 'text-fg-3 line-through')}>{t.title}</p>
                    <p className="text-xs text-fg-3">
                      {t.user && <Link to={`/quan-tri/khach-hang?id=${t.user.id}`} className="hover:text-accent">{t.user.fullName || t.user.username}</Link>}
                      {' '}bởi {t.createdBy}
                    </p>
                  </div>
                  {t.dueAt && <span className={cx('text-xs', late ? 'font-semibold text-danger' : 'text-fg-2')}>{late ? 'Trễ hạn ' : 'Hạn '}{dt(t.dueAt)}</span>}
                  <button type="button" aria-label={`Xoá việc ${t.title}`} onClick={() => act(() => adminApi.deleteTask(t.id))} className="rounded-ctl p-1.5 text-fg-3 opacity-0 hover:text-danger focus:opacity-100 group-hover:opacity-100"><Trash size={15} /></button>
                </li>
              )
            })}
          </ul>
        )}
      </Panel>
    </div>
  )
}
