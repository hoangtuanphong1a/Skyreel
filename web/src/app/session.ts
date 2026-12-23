import { useEffect, useState } from 'react'
import { getUser, onUserChange } from '../api/user'
import { PLAN_ORDER, effectivePlan, loadPlans } from '../api/plans'
import type { PaidPlanId, Plan, User } from '../api/types'

export function useUser(): { user: User | null; plan: Plan; loading: boolean } {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)
  useEffect(() => {
    let alive = true
    getUser().then((u) => { if (alive) { setUser(u); setLoading(false) } })
    const off = onUserChange((u) => setUser(u))
    return () => { alive = false; off() }
  }, [])
  return { user, plan: effectivePlan(user), loading }
}

/** Danh sách gói đang bán, tải từ server; lỗi thì dùng bản sao trên máy. */
export function usePlans(): PaidPlanId[] {
  const [order, setOrder] = useState<PaidPlanId[]>(PLAN_ORDER)
  useEffect(() => {
    let alive = true
    loadPlans().then((o) => { if (alive && o.length) setOrder(o) }).catch(() => {})
    return () => { alive = false }
  }, [])
  return order
}
