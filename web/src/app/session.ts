import { useEffect, useState } from 'react'
import { getUser, onUserChange } from '../api/user'
import { PLANS } from '../api/plans'
import type { Plan, User } from '../api/types'

export function useUser(): { user: User | null; plan: Plan; loading: boolean } {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)
  useEffect(() => {
    let alive = true
    getUser().then((u) => { if (alive) { setUser(u); setLoading(false) } })
    const off = onUserChange((u) => setUser(u))
    return () => { alive = false; off() }
  }, [])
  return { user, plan: PLANS[user?.plan ?? 'free'], loading }
}
