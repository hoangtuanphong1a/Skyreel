import { Navigate, useLocation } from 'react-router'
import type { ReactNode } from 'react'
import { useUser } from './session'
import { Skeleton } from '../ui/Skeleton'

export function RequireAuth({ children }: { children: ReactNode }) {
  const { user, loading } = useUser()
  const loc = useLocation()
  if (loading) {
    return (
      <div className="mx-auto max-w-6xl space-y-4 p-6">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-48 w-full" />
      </div>
    )
  }
  if (!user) return <Navigate to={`/dang-nhap?next=${encodeURIComponent(loc.pathname)}`} replace />
  return <>{children}</>
}
