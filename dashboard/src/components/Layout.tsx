import { CalendarDays, Clock, LayoutDashboard, LogOut } from 'lucide-react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { AuroraBackground } from './AuroraBackground'
import { LedDot } from './LedDot'
import { ToastProvider } from './Toast'

const NAV_ITEMS = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/entries', label: 'Time Entries', icon: Clock, end: false },
  { to: '/shifts', label: 'Shifts & Reports', icon: CalendarDays, end: false },
]

const TITLES: Record<string, string> = {
  '/': 'Dashboard',
  '/entries': 'Time Entries',
  '/shifts': 'Shifts & Reports',
}

// App shell: sidebar on the left, header on top, page content below.
export function Layout() {
  const { profile, logout } = useAuth()
  const location = useLocation()
  const title = TITLES[location.pathname] ?? 'Dashboard'
  const initial = profile?.name ? profile.name.charAt(0).toUpperCase() : '?'

  return (
    <ToastProvider>
      <AuroraBackground />

      <aside className="fixed inset-y-0 left-0 z-20 flex w-20 flex-col border-r border-border bg-surface backdrop-blur-md lg:w-64">
        <div className="flex h-16 items-center justify-center gap-3 border-b border-border px-4 lg:justify-start lg:px-6">
          <LedDot color="#22d3ee" size={6} />
          <span className="hidden text-[11px] font-semibold uppercase tracking-[1px] text-cyan lg:inline">
            Time Tracker
          </span>
        </div>

        <nav className="flex flex-1 flex-col gap-1 p-3">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                title={item.label}
                className={({ isActive }) =>
                  `flex h-11 items-center justify-center gap-3 rounded-lg border text-[15px] font-medium transition-colors lg:justify-start lg:px-4 ${
                    isActive
                      ? 'border-primary/50 bg-primary-soft text-cyan'
                      : 'border-transparent text-text-muted hover:bg-surface-strong hover:text-text'
                  }`
                }
              >
                <Icon size={20} />
                <span className="hidden lg:inline">{item.label}</span>
              </NavLink>
            )
          })}
        </nav>

        <div className="border-t border-border p-3">
          <button
            type="button"
            onClick={logout}
            title="Sign out"
            className="flex h-11 w-full items-center justify-center gap-3 rounded-lg border border-transparent text-[15px] font-medium text-text-muted transition-colors hover:bg-danger-soft hover:text-danger lg:justify-start lg:px-4"
          >
            <LogOut size={20} />
            <span className="hidden lg:inline">Sign out</span>
          </button>
        </div>
      </aside>

      <div className="min-h-screen pl-20 lg:pl-64">
        <header className="sticky top-0 z-10 flex h-16 items-center justify-between border-b border-border bg-surface px-6 backdrop-blur-md">
          <h1 className="text-xl font-semibold leading-[26px] text-text">{title}</h1>
          <div className="flex items-center gap-3">
            <div className="hidden text-right sm:block">
              <p className="text-[15px] font-semibold leading-5 text-text">{profile?.name}</p>
              <p className="text-xs capitalize leading-4 text-text-muted">{profile?.role}</p>
            </div>
            <div className="flex h-10 w-10 items-center justify-center rounded-full border border-border-strong bg-primary-soft text-[15px] font-semibold text-cyan">
              {initial}
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1280px] p-6">
          <Outlet />
        </main>
      </div>
    </ToastProvider>
  )
}