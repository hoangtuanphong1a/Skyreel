/** Gọi các API quản trị (chỉ ADMIN/SUPERADMIN). */
import { api, apiPage } from '../api/http'
import type { Order, OrderStatus } from '../api/orders'
import type { Role } from '../api/types'

export type UserStatus = 'ACTIVE' | 'INACTIVE' | 'BANNED'
export interface TagLite { id: number; name: string; color: string }

export interface AdminUser {
  id: number
  fullName: string | null
  username: string
  email: string | null
  phone: string | null
  role: Role
  status: UserStatus
  createdAt: string
  lastLoginAt: string | null
  planCode: string | null
  planExpiresAt: string | null
  tags: { tag: TagLite }[]
}

export interface Subscription { id: number; planCode: string; startsAt: string; endsAt: string; priceVnd: number; note: string | null; createdBy: string | null; createdAt: string }
export interface AdminOrder extends Order { id: number; note: string | null; paidVia: string | null; bankRef: string | null; user?: { id: number; username: string; fullName: string | null } }
export interface CrmTask { id: number; userId: number; title: string; dueAt: string | null; doneAt: string | null; createdBy: string; createdAt: string; user?: { id: number; username: string; fullName: string | null } }
export interface Tag extends TagLite { _count?: { users: number } }

export interface ServerPlan {
  code: string; name: string; tagline: string | null; priceVnd: number; compareVnd: number | null; durationDays: number
  maxProjects: number | null; maxSeconds: number; resolutions: string[]; watermark: boolean; aiClips: number; brand: boolean
  clientWork: string; storageMb: number; highlight: boolean; active: boolean; sortOrder: number
}

export interface Stats {
  customers: { total: number; locked: number; activePlan: number }
  monthRevenue: number
  totalRevenue: number
  system: { uptime: number; heapMb: number }
  pendingOrders: number
  shortOrders: { code: string; amountVnd: number; note: string | null; user: { id: number; username: string } }[]
  expiring: { id: number; username: string; fullName: string | null; planCode: string | null; planExpiresAt: string }[]
  openTasks: CrmTask[]
  days: { date: string; users: number; revenue: number; orders: number }[]
}

export interface Revenue {
  days: 30 | 90 | 365
  bucket: 'day' | 'week' | 'month'
  series: { start: string; revenue: number; count: number }[]
  total: number; count: number; prevTotal: number; prevCount: number
  byPlan: { code: string; revenue: number; count: number }[]
  activeSubscribers: number
  recent: { id: number; createdAt: string; priceVnd: number; planCode: string; note: string | null; createdBy: string | null; user: { id: number; username: string; fullName: string | null } }[]
}

export interface AuditLog { id: number; username: string | null; action: string; entityType: string; entityId: string | null; summary: string; ipAddress: string | null; device: string | null; createdAt: string }

export interface Settings {
  siteName: string | null; email: string | null; phone: string | null; zaloUrl: string | null; zaloQrImage: string | null
  facebookUrl: string | null; tiktokUrl: string | null; bankCode: string | null; bankAccount: string | null; bankHolder: string | null
}

const qs = (o: Record<string, string | number | undefined>) => {
  const p = new URLSearchParams()
  for (const [k, v] of Object.entries(o)) if (v !== undefined && v !== '') p.set(k, String(v))
  const s = p.toString()
  return s ? `?${s}` : ''
}

export const adminApi = {
  stats: () => api<Stats>('/admin/stats'),

  users: (q: { page?: number; limit?: number; search?: string; status?: UserStatus; role?: Role }) => apiPage<AdminUser[]>('/users' + qs(q)),
  user: (id: number) => api<AdminUser>(`/users/${id}`),
  createUser: (b: { fullName?: string; username: string; phone?: string; email?: string; password: string }) => api<AdminUser>('/users', { method: 'POST', body: b }),
  updateUser: (id: number, b: Partial<{ fullName: string; phone: string; email: string; password: string; role: Role }>) => api<AdminUser>(`/users/${id}`, { method: 'PATCH', body: b }),
  setStatus: (id: number, status: UserStatus) => api<AdminUser>(`/users/${id}/status`, { method: 'PATCH', body: { status } }),

  subscriptions: (id: number) => api<Subscription[]>(`/users/${id}/subscriptions`),
  grant: (id: number, b: { planCode: string; periods?: number; priceVnd?: number; note?: string }) => api<Subscription>(`/users/${id}/subscriptions`, { method: 'POST', body: b }),
  stopPlan: (id: number) => api<null>(`/users/${id}/subscriptions/stop`, { method: 'POST', body: {} }),
  userOrders: (id: number) => api<AdminOrder[]>(`/users/${id}/orders`),

  tags: () => api<Tag[]>('/admin/tags'),
  createTag: (name: string, color: string) => api<Tag>('/admin/tags', { method: 'POST', body: { name, color } }),
  deleteTag: (id: number) => api<null>(`/admin/tags/${id}`, { method: 'DELETE' }),
  setTags: (userId: number, tagIds: number[]) => api<null>(`/users/${userId}/tags`, { method: 'PUT', body: { tagIds } }),

  tasks: (open?: boolean) => api<CrmTask[]>('/admin/tasks' + (open ? '?open=1' : '')),
  userTasks: (userId: number) => api<CrmTask[]>(`/users/${userId}/tasks`),
  createTask: (userId: number, title: string, dueAt?: string) => api<CrmTask>(`/users/${userId}/tasks`, { method: 'POST', body: { title, dueAt } }),
  updateTask: (id: number, b: { title?: string; dueAt?: string | null; done?: boolean }) => api<CrmTask>(`/admin/tasks/${id}`, { method: 'PATCH', body: b }),
  deleteTask: (id: number) => api<null>(`/admin/tasks/${id}`, { method: 'DELETE' }),

  orders: (status?: OrderStatus) => api<AdminOrder[]>('/admin/orders' + qs({ status })),
  confirmOrder: (code: string, bankRef?: string) => api<null>(`/admin/orders/${encodeURIComponent(code)}/confirm`, { method: 'POST', body: { bankRef } }),

  plans: () => api<ServerPlan[]>('/admin/plans'),
  updatePlan: (code: string, b: Partial<ServerPlan>) => api<ServerPlan>(`/admin/plans/${code}`, { method: 'PATCH', body: b }),
  revenue: (days: 30 | 90 | 365 = 30) => api<Revenue>(`/admin/revenue?days=${days}`),

  audit: (q: { page?: number; limit?: number; action?: string; entityType?: string }) => apiPage<AuditLog[]>('/audit-logs' + qs(q)),

  settings: () => api<Settings>('/website-settings'),
  saveSettings: (b: Partial<Settings>) => api<Settings>('/website-settings', { method: 'PATCH', body: b }),
}

/** Mật khẩu tạm 10 ký tự, đủ chữ hoa, chữ thường, số. */
export function tempPassword(): string {
  const sets = ['ABCDEFGHJKLMNPQRSTUVWXYZ', 'abcdefghijkmnpqrstuvwxyz', '23456789']
  const all = sets.join('')
  const pick = (s: string) => s[crypto.getRandomValues(new Uint32Array(1))[0] % s.length]
  const chars = sets.map(pick)
  while (chars.length < 10) chars.push(pick(all))
  return chars.sort(() => (crypto.getRandomValues(new Uint8Array(1))[0] > 127 ? 1 : -1)).join('')
}
