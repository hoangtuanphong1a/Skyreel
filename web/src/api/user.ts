import { get, set, stores } from './db'
import { ApiError, api, refresh, setToken } from './http'
import { effectivePlan } from './plans'
import type { PaidPlanId, Plan, Role, User } from './types'

type Listener = (u: User | null) => void
const listeners = new Set<Listener>()

let session: User | null = null
let booted: Promise<User | null> | null = null

function publish(u: User | null) {
  session = u
  booted = Promise.resolve(u)
  listeners.forEach((f) => f(u))
}

export function onUserChange(f: Listener) { listeners.add(f); return () => { listeners.delete(f) } }

interface ServerUser {
  id: number
  fullName: string
  username: string
  email: string | null
  role: Role
  planCode: string | null
  planExpiresAt: string | null
}

type Brand = User['brand']
const DEFAULT_BRAND: Brand = { company: '', color: '#0077b6' }
const brandKey = (id: string) => `brand:${id}`

async function toUser(s: ServerUser): Promise<User> {
  const id = String(s.id)
  const brand = (await get<Brand>(brandKey(id), stores.user)) ?? DEFAULT_BRAND
  const code = s.planCode
  const planCode = code === 'day' || code === 'week' || code === 'month' || code === 'year' ? (code as PaidPlanId) : null
  return { id, username: s.username, name: s.fullName, email: s.email, role: s.role, planCode, planExpiresAt: s.planExpiresAt, brand }
}

/** Người đang đăng nhập. Lần đầu sẽ thử đổi cookie refresh lấy phiên. */
export function getUser(): Promise<User | null> {
  booted ??= (async () => {
    if (!(await refresh())) return null
    try {
      session = await toUser(await api<ServerUser>('/auth/me'))
    } catch {
      setToken(null)
      session = null
    }
    return session
  })()
  return booted
}

export async function login(username: string, password: string): Promise<User> {
  const data = await api<{ accessToken: string; user: ServerUser }>('/auth/login', { method: 'POST', body: { username: username.trim(), password } })
  setToken(data.accessToken)
  const u = await toUser(data.user)
  publish(u)
  return u
}

export async function signOut() {
  try { await api('/auth/logout', { method: 'POST', body: {} }) } catch { /* phiên đã hết thì thôi */ }
  setToken(null)
  publish(null)
}

/** Tên lưu trên server; thương hiệu lưu trên máy theo tài khoản. */
export async function updateUser(patch: { name?: string; brand?: Partial<Brand> }): Promise<User> {
  const cur = await getUser()
  if (!cur) throw new ApiError('Chưa đăng nhập', 401)
  let next: User = cur
  if (patch.name !== undefined && patch.name !== cur.name) {
    const s = await api<ServerUser>('/auth/me', { method: 'PATCH', body: { fullName: patch.name } })
    next = { ...next, name: s.fullName }
  }
  if (patch.brand) {
    const brand = { ...cur.brand, ...patch.brand }
    await set(brandKey(cur.id), brand, stores.user)
    next = { ...next, brand }
  }
  publish(next)
  return next
}

/** Đọc lại tài khoản từ server (vd. sau khi thanh toán xong để thấy gói mới). */
export async function refreshMe(): Promise<User | null> {
  const cur = await getUser()
  if (!cur) return null
  const u = await toUser(await api<ServerUser>('/auth/me'))
  publish(u)
  return u
}

export async function currentPlan(): Promise<Plan> {
  return effectivePlan(await getUser())
}

/** Chỉ dùng trong test: đặt phiên mà không gọi server. */
export function setSession(u: User | null) { publish(u) }
