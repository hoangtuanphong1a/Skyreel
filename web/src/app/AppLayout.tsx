import { CaretDown, List, Plus, ShieldCheck, SignOut, Tag, UserCircle, X } from '@phosphor-icons/react'
import { motion } from 'motion/react'
import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router'
import { listProjects } from '../api/projects'
import { isStaff } from '../api/plans'
import { signOut } from '../api/user'
import { useT, type Key } from '../i18n'
import { cx } from '../lib/format'
import { Button } from '../ui/Button'
import { Badge } from '../ui/Chip'
import { LangSwitch } from '../ui/LangSwitch'
import { Logo } from '../ui/Logo'
import { useUser } from './session'
import { useTheme } from './useTheme'

const NAV: { to: string; label: Key; end?: boolean }[] = [
  { to: '/', label: 'nav.home', end: true },
  { to: '/du-an', label: 'nav.projects' },
  { to: '/chinh-sua', label: 'nav.cut' },
  { to: '/mau', label: 'nav.templates' },
  { to: '/tep', label: 'nav.files' },
  { to: '/cong-cu/lam-net', label: 'nav.tools' },
]

function AccountMenu() {
  const { user, plan } = useUser()
  const { t, tc, date } = useT()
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
        aria-label={t('nav.account')}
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
            <p className="truncate text-xs text-fg-3">@{user.username}</p>
            <div className="mt-2 flex items-center justify-between text-xs text-fg-2">
              <Badge tone="accent">{t('common.plan', { name: tc(plan.name) })}</Badge>
              <span className="num">{t('nav.projectCount', { n: count ?? '-', max: plan.maxProjects ?? '∞' })}</span>
            </div>
            {user.role === 'USER' && user.planExpiresAt && plan.id !== 'free' && <p className="num mt-1.5 text-xs text-fg-3">{t('pricing.until', { d: date(user.planExpiresAt) })}</p>}
          </div>
          <div className="my-1 h-px bg-line" />
          <button role="menuitem" type="button" onClick={() => { setOpen(false); nav('/tai-khoan') }} className="flex w-full items-center gap-2 rounded-ctl px-2.5 py-2 text-sm hover:bg-surface-2">
            <UserCircle size={16} /> {t('nav.account')}
          </button>
          <button role="menuitem" type="button" onClick={() => { setOpen(false); nav('/bang-gia') }} className="flex w-full items-center gap-2 rounded-ctl px-2.5 py-2 text-sm hover:bg-surface-2">
            <Tag size={16} /> {t('nav.pricing')}
          </button>
          {isStaff(user) && (
            <button role="menuitem" type="button" onClick={() => { setOpen(false); nav('/quan-tri') }} className="flex w-full items-center gap-2 rounded-ctl px-2.5 py-2 text-sm hover:bg-surface-2">
              <ShieldCheck size={16} /> {t('nav.admin')}
            </button>
          )}
          <button role="menuitem" type="button" onClick={async () => { await signOut(); nav('/dang-nhap') }} className="flex w-full items-center gap-2 rounded-ctl px-2.5 py-2 text-sm text-fg-2 hover:bg-surface-2">
            <SignOut size={16} /> {t('nav.signOut')}
          </button>
        </div>
      )}
    </div>
  )
}

export function AppLayout() {
  useTheme('dark')
  const { user } = useUser()
  const { t } = useT()
  const [menu, setMenu] = useState(false)
  const loc = useLocation()
  const nav = useNavigate()
  useEffect(() => setMenu(false), [loc.pathname])

  const linkCls = ({ isActive }: { isActive: boolean }) =>
    cx('rounded-full px-3 py-2 text-sm font-medium transition-colors', isActive ? 'bg-surface-2 text-fg' : 'text-fg-2 hover:text-fg')
  const isActive = (n: (typeof NAV)[number]) => (n.end ? loc.pathname === n.to : loc.pathname.startsWith(n.to))

  return (
    <div className="flex min-h-[100dvh] flex-col bg-bg">
      <header className="sticky top-0 z-30 px-3 pt-3 md:px-6">
        <div className="mx-auto flex h-14 max-w-6xl items-center gap-3 rounded-full border border-white/10 bg-surface/50 pl-4 pr-2 shadow-[0_8px_30px_-12px_rgb(3_4_94/0.18)] backdrop-blur-md">
          <Link to="/" aria-label={t('nav.homeAria')} className="shrink-0"><Logo size={26} /></Link>
          {user && (
            <nav aria-label={t('nav.main')} className="mx-auto hidden items-center rounded-full bg-surface-2/70 p-1 md:flex">
              {NAV.map((n) => (
                <NavLink key={n.to} to={n.to} end={n.end} className={cx('relative rounded-full px-4 py-1.5 text-sm font-medium transition-colors', isActive(n) ? 'text-fg' : 'text-fg-2 hover:text-fg')}>
                  {isActive(n) && <motion.span layoutId="nav-pill" transition={{ type: 'spring', stiffness: 380, damping: 32 }} className="absolute inset-0 -z-0 rounded-full bg-surface shadow-sm ring-1 ring-line" />}
                  <span className="relative">{t(n.label)}</span>
                </NavLink>
              ))}
            </nav>
          )}
          <div className={cx('flex items-center gap-1.5', !user && 'ml-auto', 'max-md:ml-auto')}>
            <LangSwitch className="hidden sm:flex" />
            {!user && <NavLink to="/bang-gia" className={linkCls}>{t('nav.pricing')}</NavLink>}
            {user ? (
              <>
                <Button size="md" onClick={() => nav('/?moi=1')} className="hidden rounded-full sm:inline-flex"><Plus size={16} weight="bold" /> {t('common.newProject')}</Button>
                <AccountMenu />
                <Button variant="subtle" icon className="rounded-full md:hidden" aria-label={menu ? t('nav.closeMenu') : t('nav.openMenu')} onClick={() => setMenu((m) => !m)}>
                  {menu ? <X size={20} /> : <List size={20} />}
                </Button>
              </>
            ) : (
              <Button className="rounded-full" onClick={() => nav('/dang-nhap')}>{t('nav.signIn')}</Button>
            )}
          </div>
        </div>
        {menu && user && (
          <nav aria-label={t('nav.mainCompact')} className="mx-auto mt-2 flex max-w-6xl flex-col gap-1 rounded-xl border border-line bg-surface p-3 shadow-pop md:hidden">
            {NAV.map((n) => <NavLink key={n.to} to={n.to} end={n.end} className={linkCls}>{t(n.label)}</NavLink>)}
            <NavLink to="/bang-gia" className={linkCls}>{t('nav.pricing')}</NavLink>
            <LangSwitch className="mt-1 self-start sm:hidden" />
            <Button className="mt-2" onClick={() => nav('/?moi=1')}><Plus size={16} weight="bold" /> {t('common.newProject')}</Button>
          </nav>
        )}
      </header>
      <main className="flex-1">
        <Outlet />
      </main>
    </div>
  )
}
