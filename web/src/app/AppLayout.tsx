import { CaretDown, List, Plus, SignOut, UserCircle, X } from '@phosphor-icons/react'
import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router'
import { listProjects } from '../api/projects'
import { signOut } from '../api/user'
import { cx } from '../lib/format'
import { Button } from '../ui/Button'
import { Badge } from '../ui/Chip'
import { Logo } from '../ui/Logo'
import { useUser } from './session'
import { useTheme } from './useTheme'

const NAV = [
  { to: '/', label: 'Trang chủ', end: true },
  { to: '/du-an', label: 'Dự án' },
  { to: '/mau', label: 'Mẫu' },
  { to: '/tep', label: 'Tệp' },
]

function AccountMenu() {
  const { user, plan } = useUser()
  const [open, setOpen] = useState(false)
  const [count, setCount] = useState<number | null>(null)
  const ref = useRef<HTMLDivElement>(null)
  const nav = useNavigate()
  useEffect(() => {
    if (!open) return
    listProjects().then((l) => setCount(l.length)).catch(() => setCount(null))
    const close = (e: PointerEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false) }
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false) }
    document.addEventListener('pointerdown', close)
    document.addEventListener('keydown', esc)
    return () => { document.removeEventListener('pointerdown', close); document.removeEventListener('keydown', esc) }
  }, [open])
  if (!user) return null
  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="Tài khoản"
        onClick={() => setOpen((o) => !o)}
        className="flex h-9 items-center gap-1.5 rounded-full border border-line pl-1 pr-2 hover:bg-surface-2"
      >
        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-navy text-xs font-semibold text-mist">
          {user.name.slice(0, 1).toUpperCase()}
        </span>
        <CaretDown size={12} className="text-fg-3" />
      </button>
      {open && (
        <div role="menu" className="absolute right-0 top-full z-40 mt-2 w-64 rounded-card border border-line bg-surface p-1.5 shadow-pop">
          <div className="px-2.5 py-2">
            <p className="truncate text-sm font-semibold">{user.name}</p>
            <p className="truncate text-xs text-fg-3">{user.email}</p>
            <div className="mt-2 flex items-center justify-between text-xs text-fg-2">
              <Badge tone="accent">Gói {plan.name}</Badge>
              <span className="num">{count ?? '-'}/{plan.maxProjects ?? '∞'} dự án</span>
            </div>
          </div>
          <div className="my-1 h-px bg-line" />
          <button role="menuitem" type="button" onClick={() => { setOpen(false); nav('/tai-khoan') }} className="flex w-full items-center gap-2 rounded-ctl px-2.5 py-2 text-sm hover:bg-surface-2">
            <UserCircle size={16} /> Tài khoản
          </button>
          <button role="menuitem" type="button" onClick={() => { setOpen(false); nav('/bang-gia') }} className="flex w-full items-center gap-2 rounded-ctl px-2.5 py-2 text-sm hover:bg-surface-2">
            <span className="w-4" /> Bảng giá
          </button>
          <button role="menuitem" type="button" onClick={async () => { await signOut(); nav('/dang-nhap') }} className="flex w-full items-center gap-2 rounded-ctl px-2.5 py-2 text-sm text-fg-2 hover:bg-surface-2">
            <SignOut size={16} /> Đăng xuất
          </button>
        </div>
      )}
    </div>
  )
}

export function AppLayout() {
  useTheme('light')
  const { user } = useUser()
  const [menu, setMenu] = useState(false)
  const loc = useLocation()
  const nav = useNavigate()
  useEffect(() => setMenu(false), [loc.pathname])

  const linkCls = ({ isActive }: { isActive: boolean }) =>
    cx('rounded-ctl px-3 py-2 text-sm font-medium transition-colors', isActive ? 'bg-surface-2 text-fg' : 'text-fg-2 hover:text-fg')

  return (
    <div className="flex min-h-[100dvh] flex-col bg-bg">
      <header className="sticky top-0 z-30 border-b border-line bg-surface/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-7xl items-center gap-6 px-4 md:px-6">
          <Link to="/" aria-label="SkyReel, về trang chủ"><Logo /></Link>
          {user && (
            <nav aria-label="Chính" className="hidden items-center gap-1 md:flex">
              {NAV.map((n) => <NavLink key={n.to} to={n.to} end={n.end} className={linkCls}>{n.label}</NavLink>)}
            </nav>
          )}
          <div className="ml-auto flex items-center gap-2">
            <NavLink to="/bang-gia" className={(a) => cx(linkCls(a), 'hidden sm:inline-flex')}>Bảng giá</NavLink>
            {user ? (
              <>
                <Button size="md" onClick={() => nav('/?moi=1')} className="hidden sm:inline-flex"><Plus size={16} weight="bold" /> Dự án mới</Button>
                <AccountMenu />
                <Button variant="subtle" icon className="md:hidden" aria-label={menu ? 'Đóng menu' : 'Mở menu'} onClick={() => setMenu((m) => !m)}>
                  {menu ? <X size={20} /> : <List size={20} />}
                </Button>
              </>
            ) : (
              <Button onClick={() => nav('/dang-nhap')}>Đăng nhập</Button>
            )}
          </div>
        </div>
        {menu && user && (
          <nav aria-label="Chính (thu gọn)" className="flex flex-col gap-1 border-t border-line px-4 py-3 md:hidden">
            {NAV.map((n) => <NavLink key={n.to} to={n.to} end={n.end} className={linkCls}>{n.label}</NavLink>)}
            <NavLink to="/bang-gia" className={linkCls}>Bảng giá</NavLink>
            <Button className="mt-2" onClick={() => nav('/?moi=1')}><Plus size={16} weight="bold" /> Dự án mới</Button>
          </nav>
        )}
      </header>
      <main className="flex-1">
        <Outlet />
      </main>
    </div>
  )
}
