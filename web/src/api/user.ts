import { del, get, set, stores, uid } from './db'
import { PLANS } from './plans'
import type { Plan, PlanId, User } from './types'

const KEY = 'me'
type Listener = (u: User | null) => void
const listeners = new Set<Listener>()
const notify = (u: User | null) => listeners.forEach((f) => f(u))

export function onUserChange(f: Listener) { listeners.add(f); return () => { listeners.delete(f) } }

export async function getUser(): Promise<User | null> {
  return (await get<User>(KEY, stores.user)) ?? null
}

export async function signIn(email: string, name?: string): Promise<User> {
  const cur = await getUser()
  const user: User = cur && cur.email === email
    ? cur
    : { id: uid('u_'), email, name: name?.trim() || email.split('@')[0], plan: 'free', brand: { company: '', color: '#0077b6' } }
  await set(KEY, user, stores.user)
  notify(user)
  return user
}

export async function signOut() {
  await del(KEY, stores.user)
  notify(null)
}

export async function updateUser(patch: Partial<Omit<User, 'id'>>): Promise<User> {
  const cur = await getUser()
  if (!cur) throw new Error('Chưa đăng nhập')
  const next = { ...cur, ...patch, brand: { ...cur.brand, ...(patch.brand ?? {}) } }
  await set(KEY, next, stores.user)
  notify(next)
  return next
}

/** Chế độ demo: đổi gói không qua thanh toán. */
export async function setPlan(id: PlanId) { return updateUser({ plan: id }) }

export async function currentPlan(): Promise<Plan> {
  const u = await getUser()
  return PLANS[u?.plan ?? 'free']
}
