import { api } from './http'
import type { PaidPlanId } from './types'

export type OrderStatus = 'PENDING' | 'PAID' | 'CANCELLED' | 'EXPIRED'

export interface Order {
  code: string
  planCode: PaidPlanId
  periods: number
  amountVnd: number
  status: OrderStatus
  expiresAt: string
  paidAt: string | null
  createdAt: string
  plan?: { code: string; name: string; durationDays: number } | null
  payment?: { bankCode: string | null; bankAccount: string | null; bankHolder: string | null }
}

export const createOrder = (planCode: PaidPlanId, periods = 1) => api<Order>('/orders', { method: 'POST', body: { planCode, periods } })
export const getOrder = (code: string) => api<Order>(`/orders/${encodeURIComponent(code)}`)
export const listOrders = () => api<Order[]>('/orders')
export const cancelOrder = (code: string) => api<null>(`/orders/${encodeURIComponent(code)}/cancel`, { method: 'POST', body: {} })

/** Ảnh QR chuyển khoản theo chuẩn VietQR (app ngân hàng quét là điền sẵn số tiền và nội dung). */
export function vietQrUrl(o: Order): string | null {
  const p = o.payment
  if (!p?.bankCode || !p.bankAccount) return null
  const q = new URLSearchParams({ amount: String(o.amountVnd), addInfo: o.code })
  if (p.bankHolder) q.set('accountName', p.bankHolder)
  return `https://img.vietqr.io/image/${encodeURIComponent(p.bankCode)}-${encodeURIComponent(p.bankAccount)}-compact2.png?${q}`
}
