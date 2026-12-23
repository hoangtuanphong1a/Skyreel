import {
  ArrowSquareOut, Bell, ChartBar, CheckSquare, ClockCounterClockwise, Gauge, List, Receipt, SignOut, SlidersHorizontal, Tag, UsersThree, X,
} from '@phosphor-icons/react'
import type { Icon } from '@phosphor-icons/react'
import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useState } from 'react'
import { Link, Navigate, NavLink, Outlet, useLocation, useNavigate } from 'react-router'
import { isStaff } from '../api/plans'
import { signOut } from '../api/user'
import { useUser } from '../app/session'
import { useTheme } from '../app/useTheme'
import { cx } from '../lib/format'
import { Logo } from '../ui/Logo'
import { Skeleton } from '../ui/Skeleton'
import { adminApi } from './api'

type Badge = 'orders' | 'tasks'
type Item = { to: string; label: string; icon: Icon; end?: boolean; badge?: Badge }
type Group = { label?: string; items: Item[] }

/** Cùng cách chia nhóm với sidebar quản trị của cvtot: tổng quan, quản lý, hệ thống. */
const NAV: Group[] = [
  {
    items: [
      { to: '/quan-tri', label: 'Tổng quan', icon: Gauge, end: true },
      { to: '/quan-tri/doanh-thu', label: 'Doanh thu', icon: ChartBar },
    ],
  },
  {
    label: 'Quản lý',
    items: [
      { to: '/quan-tri/khach-hang', label: 'Khách hàng', icon: UsersThree },
      { to: '/quan-tri/don-hang', label: 'Đơn hàng', icon: Receipt, badge: 'orders' },
      { to: '/quan-tri/viec-can-lam', label: 'Việc cần làm', icon: CheckSquare, badge: 'tasks' },
      { to: '/quan-tri/goi', label: 'Gói', icon: Tag },
    ],
  },
  {
    label: 'Hệ thống',
    items: [
      { to: '/quan-tri/nhat-ky', label: 'Nhật ký', icon: ClockCounterClockwise },
      { to: '/quan-tri/cai-dat', label: 'Cấu hình', icon: SlidersHorizontal },
    ],
  },
]

type Counts = { orders: number; tasks: number; overdue: number }

function SidebarNav({ counts }: { counts: Counts }) {
  return (
    <nav aria-label="Quản trị" className="space-y-6">
      {NAV.map((g, i) => (
        <div key={g.label ?? i} className="space-y-1">
          {g.label && <p className="px-3 pb-1 text-xs font-medium uppercase tracking-wide text-fg-3">{g.label}</p>}
          {g.items.map(({ to, label, icon: I, end, badge }) => {
            const n = badge ? counts[badge] : 0
            const red = badge === 'tasks' ? counts.overdue > 0 : badge === 'orders' && n > 0
            return (
              <NavLink
                key={to}
                to={to}
                end={end}
                className={({ isActive }) => cx(
                  'relative flex h-10 items-center gap-3 rounded-lg px-3 text-sm font-medium transition-colors',
                  isActive ? 'bg-accent-soft text-accent' : 'text-fg-2 hover:bg-surface-2 hover:text-fg',
                )}
              >
                {({ isActive }) => (<>
                {isActive && (
                  <motion.span layoutId="admin-nav-active" className="absolute inset-y-2 left-0 w-0.5 rounded-full bg-accent" transition={{ type: 'spring', stiffness: 300, damping: 30 }} />
                )}
                <I size={17} className="shrink-0" /> {label}
                {n > 0 && (
                  <span className={cx('ml-auto flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[11px] font-bold tabular-nums', red ? 'bg-danger text-white' : 'bg-surface-3 text-fg')}>
                    {n > 99 ? '99+' : n}
                    <span className="sr-only">{badge === 'orders' ? ' đơn cần xem' : counts.overdue ? ` việc đang mở, ${counts.overdue} quá hạn` : ' việc đang mở'}</span>
                  </span>
                )}
                </>)}
              </NavLink>
            )
          })}
        </div>
      ))}
    </nav>
  )
}

export function AdminLayout() {
  useTheme('dark')
  const { user, loading } = useUser()
  const nav = useNavigate()
  const { pathname } = useLocation()
  const [drawer, setDrawer] = useState(false)
  const [counts, setCounts] = useState<Counts>({ orders: 0, tasks: 0, overdue: 0 })

  // Đổi trang thì đóng drawer (chỉnh state ngay khi render, không cần effect).
  const [lastPath, setLastPath] = useState(pathname)
  if (lastPath !== pathname) { setLastPath(pathname); setDrawer(false) }

  const staff = isStaff(user)
  useEffect(() => {
    if (!staff) return
    adminApi.stats().then((s) => {
      const now = Date.now()
      setCounts({
        orders: s.pendingOrders + s.shortOrders.length,
        tasks: s.openTasks.length,
        overdue: s.openTasks.filter((t) => t.dueAt && new Date(t.dueAt).getTime() < now).length,
      })
    }).catch(() => {})
  }, [staff, pathname])

  if (loading) return <div className="p-6"><Skeleton className="h-40 w-full" /></div>
  if (!user) return <Navigate to="/dang-nhap?next=%2Fquan-tri" replace />
  if (!staff) return <Navigate to="/" replace />

  const sidebar = (
    <div className="flex h-full flex-col">
      <div className="flex h-16 items-center px-5"><Link to="/quan-tri" aria-label="Tổng quan quản trị"><Logo /></Link></div>
      <div className="flex-1 overflow-y-auto px-3 py-4"><SidebarNav counts={counts} /></div>
      <div className="border-t border-line p-3">
        <div className="flex items-center gap-3 rounded-lg p-2">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-accent-soft text-xs font-semibold text-accent">
            {user.name.slice(0, 1).toUpperCase()}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium">{user.name}</p>
            <p className="truncate text-xs text-fg-3">{user.role === 'SUPERADMIN' ? 'Super Admin' : 'Quản trị viên'}</p>
          </div>
          <button type="button" aria-label="Đăng xuất" onClick={async () => { await signOut(); nav('/dang-nhap') }} className="rounded-lg p-2 text-fg-2 hover:bg-surface-2 hover:text-fg">
            <SignOut size={18} />
          </button>
        </div>
      </div>
    </div>
  )

  return (
    <div className="min-h-[100dvh] bg-bg text-fg">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 border-r border-line bg-surface lg:block">{sidebar}</aside>

      <AnimatePresence>
        {drawer && (
          <>
            <motion.div className="fixed inset-0 z-40 bg-black/50 lg:hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setDrawer(false)} aria-hidden />
            <motion.aside
              role="dialog" aria-modal="true" aria-label="Menu quản trị"
              className="fixed inset-y-0 left-0 z-50 w-72 max-w-[85vw] bg-surface shadow-pop lg:hidden"
              initial={{ x: '-100%' }} animate={{ x: 0 }} exit={{ x: '-100%' }}
              transition={{ type: 'spring', stiffness: 300, damping: 32 }}
            >
              <button type="button" aria-label="Đóng menu" onClick={() => setDrawer(false)} className="absolute right-2 top-3 rounded-lg p-2 text-fg-2 hover:bg-surface-2"><X size={18} /></button>
              {sidebar}
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      <div className="lg:pl-64">
        <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-line bg-surface/85 px-4 backdrop-blur-md sm:px-6 lg:px-8">
          <button type="button" aria-label="Mở menu" onClick={() => setDrawer(true)} className="rounded-lg p-2 text-fg-2 hover:bg-surface-2 lg:hidden"><List size={20} /></button>
          <p className="text-sm font-medium text-fg-2">Quản trị</p>
          <div className="ml-auto flex items-center gap-1">
            <Link to="/" className="hidden h-9 items-center gap-1.5 rounded-lg px-3 text-sm font-medium text-fg hover:bg-surface-2 sm:inline-flex">
              Về trang chủ <ArrowSquareOut size={14} />
            </Link>
            <Link to="/quan-tri/viec-can-lam" aria-label={counts.tasks ? `Việc cần làm, ${counts.tasks} việc đang mở` : 'Việc cần làm'} className="relative flex h-9 w-9 items-center justify-center rounded-lg text-fg hover:bg-surface-2">
              <Bell size={19} />
              {counts.tasks > 0 && (
                <span aria-hidden className="absolute right-0.5 top-0.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-danger px-1 text-[10px] font-bold leading-none tabular-nums text-white ring-2 ring-bg">
                  {counts.tasks > 99 ? '99+' : counts.tasks}
                </span>
              )}
            </Link>
          </div>
        </header>
        <main className="mx-auto max-w-7xl p-4 sm:p-6 lg:p-8"><Outlet /></main>
      </div>
    </div>
  )
}
