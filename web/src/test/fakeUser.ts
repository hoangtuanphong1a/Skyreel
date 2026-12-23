import { setSession } from '../api/user'
import type { PaidPlanId, User } from '../api/types'

/** Khách có gói còn hạn 30 ngày; planCode null = chưa có gói. */
export function fakeUser(planCode: PaidPlanId | null = 'month', patch: Partial<User> = {}): User {
  return {
    id: '7', username: 'khach', name: 'Khách thử', email: null, role: 'USER',
    planCode, planExpiresAt: planCode ? new Date(Date.now() + 30 * 864e5).toISOString() : null,
    brand: { company: '', color: '#0077b6' },
    ...patch,
  }
}

export function signInAs(planCode: PaidPlanId | null = 'month', patch: Partial<User> = {}): User {
  const u = fakeUser(planCode, patch)
  setSession(u)
  return u
}

type Reply = { status?: number; data?: unknown; message?: string }

/** Giả server: khoá là "METHOD /đường-dẫn" sau /api/v1. Đường dẫn không khai báo trả 404. */
export function mockApi(routes: Record<string, Reply | ((body: unknown) => Reply)>) {
  const calls: { key: string; body: unknown }[] = []
  vi.stubGlobal('fetch', async (url: string, init?: RequestInit) => {
    const key = `${init?.method ?? 'GET'} ${String(url).replace(/^.*\/api\/v1/, '')}`
    const body = init?.body ? JSON.parse(String(init.body)) : undefined
    calls.push({ key, body })
    const r = routes[key]
    const reply: Reply = typeof r === 'function' ? r(body) : r ?? { status: 404, message: 'Không tìm thấy' }
    const status = reply.status ?? 200
    return new Response(JSON.stringify({ status: status < 400 ? 'success' : 'error', message: reply.message, data: reply.data }), { status, headers: { 'Content-Type': 'application/json' } })
  })
  return calls
}
