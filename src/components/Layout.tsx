import { useState, type ReactNode } from 'react'
import { NavLink, useLocation, useNavigate } from 'react-router-dom'
import {
  Bike,
  Camera,
  ClipboardList,
  LayoutDashboard,
  LogOut,
  Megaphone,
  Menu,
  Moon,
  Sun,
  X,
  ExternalLink,
} from 'lucide-react'
import { BrandMark } from './BrandMark'
import { useAuth } from '../contexts/AuthContext'
import { useTheme } from '../contexts/ThemeContext'
import { useToast } from '../contexts/ToastContext'
import { isSupabaseConfigured } from '../lib/supabase'

const NAV_ITEMS = [
  { to: '/', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/rides', label: 'Rides & WA Links', icon: Bike, end: false },
  { to: '/registrations', label: 'Registrations', icon: ClipboardList, end: false },
  { to: '/announcements', label: 'Announcements', icon: Megaphone, end: false },
  { to: '/past-rides', label: 'Past Rides Gallery', icon: Camera, end: false },
]

const PAGE_TITLES: Record<string, { title: string; subtitle: string }> = {
  '/': { title: 'Overview & Analytics', subtitle: 'Pack telemetry, registrations & slot capacity' },
  '/rides': { title: 'Rides & WhatsApp Links', subtitle: 'Manage catalog, posters & private group invites' },
  '/registrations': { title: 'Registrations & Waitlist', subtitle: 'Verified riders, search & CSV export' },
  '/announcements': { title: 'Live Announcements', subtitle: 'Control the live top bar on bikemytrip.in' },
  '/past-rides': { title: 'Past Rides Gallery', subtitle: 'Showcase photos & ride recaps from Ridepics' },
}

export function Layout({ children }: { children: ReactNode }) {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const { user, signOut } = useAuth()
  const { theme, toggleTheme } = useTheme()
  const toast = useToast()
  const navigate = useNavigate()
  const location = useLocation()

  const meta = PAGE_TITLES[location.pathname] ?? {
    title: 'Admin Console',
    subtitle: 'bikemytrip.in',
  }

  const handleSignOut = async () => {
    await signOut()
    toast.info('Signed out', 'Your admin session has ended.')
    navigate('/login', { replace: true })
  }

  const renderSidebarContent = (onNavigate?: () => void) => (
    <div className="flex h-full flex-col justify-between bg-[var(--bmt-bg-subtle)] border-r border-[var(--bmt-border)]">
      <div>
        {/* Brand Header */}
        <div className="flex h-16 items-center justify-between border-b border-[var(--bmt-border)] px-5">
          <BrandMark />
          {onNavigate && (
            <button
              type="button"
              onClick={onNavigate}
              className="p-1 text-[var(--bmt-text-muted)] hover:text-[var(--bmt-text)] lg:hidden"
              aria-label="Close navigation menu"
            >
              <X className="h-5 w-5" />
            </button>
          )}
        </div>

        {/* Navigation Links */}
        <nav className="mt-4 px-3 space-y-1" aria-label="Primary navigation">
          <p className="px-3 pb-2 font-mono-label text-[10px] text-[var(--bmt-text-muted)]">
            Operations
          </p>
          {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              onClick={onNavigate}
              className={({ isActive }) =>
                `group flex items-center gap-3 px-3 py-2.5 text-sm font-medium transition-colors border-l-2 ${
                  isActive
                    ? 'border-[var(--bmt-accent)] bg-[var(--bmt-card)] text-[var(--bmt-text)]'
                    : 'border-transparent text-[var(--bmt-text-muted)] hover:bg-[var(--bmt-card-hover)] hover:text-[var(--bmt-text)]'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <Icon
                    className={`h-4 w-4 shrink-0 ${
                      isActive ? 'text-[var(--bmt-accent)]' : 'text-[var(--bmt-text-muted)] group-hover:text-[var(--bmt-text)]'
                    }`}
                  />
                  <span className="truncate">{label}</span>
                </>
              )}
            </NavLink>
          ))}
        </nav>

        {/* Quick external link */}
        <div className="mt-6 px-3">
          <a
            href="https://bikemytrip.in"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-between border border-[var(--bmt-border)] bg-[var(--bmt-card)] px-3 py-2 text-xs text-[var(--bmt-text-muted)] hover:border-[var(--bmt-text-muted)] hover:text-[var(--bmt-text)] transition-colors"
          >
            <span className="font-mono-label text-[10px]">bikemytrip.in</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>
      </div>

      {/* Footer user & Sign out */}
      <div className="border-t border-[var(--bmt-border)] p-4 space-y-3">
        <div className="flex items-center gap-2">
          <span
            className={`h-2 w-2 rounded-full shrink-0 ${
              isSupabaseConfigured ? 'bg-emerald-500 dark:bg-[#D1FF00]' : 'bg-red-500'
            }`}
          />
          <span className="font-mono-label text-[10px] text-[var(--bmt-text-muted)] truncate">
            {isSupabaseConfigured ? 'Supabase Live' : 'Env Missing'}
          </span>
        </div>

        <div className="min-w-0">
          <p className="font-mono-label text-[9px] text-[var(--bmt-text-muted)]">Signed in as</p>
          <p className="truncate text-xs font-medium text-[var(--bmt-text)] mt-0.5">
            {user?.email ?? 'Admin'}
          </p>
        </div>

        <button
          type="button"
          onClick={handleSignOut}
          className="bmt-btn-secondary flex w-full cursor-pointer items-center justify-center gap-2 px-3 py-2 font-mono-label text-[11px]"
        >
          <LogOut className="h-3.5 w-3.5" />
          Sign Out
        </button>
      </div>
    </div>
  )

  return (
    <div className="min-h-screen flex bg-[var(--bmt-bg)] text-[var(--bmt-text)]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:flex lg:w-64 lg:flex-col">
        {renderSidebarContent()}
      </aside>

      {/* Mobile Sidebar Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/65 backdrop-blur-xs"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="relative z-50 w-72 max-w-[85vw] h-full">
            {renderSidebarContent(() => setSidebarOpen(false))}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col lg:pl-64">
        {/* Sticky Topbar */}
        <header className="sticky top-0 z-20 flex h-16 shrink-0 items-center justify-between gap-4 border-b border-[var(--bmt-border)] bg-[var(--bmt-bg)]/95 px-4 backdrop-blur-sm sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="border border-[var(--bmt-border)] p-2 text-[var(--bmt-text)] hover:bg-[var(--bmt-card)] lg:hidden"
              aria-label="Open navigation menu"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="min-w-0">
              <h1 className="font-display text-2xl sm:text-[26px] font-black uppercase tracking-wide leading-none truncate">
                {meta.title}
              </h1>
              <p className="hidden sm:block text-xs text-[var(--bmt-text-muted)] truncate mt-0.5">
                {meta.subtitle}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={toggleTheme}
              className="bmt-btn-secondary inline-flex cursor-pointer items-center gap-1.5 px-2.5 py-2 text-xs"
              aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
              title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              <span className="hidden sm:inline font-mono-label text-[10px]">
                {theme === 'dark' ? 'Light' : 'Dark'}
              </span>
            </button>

            <button
              type="button"
              onClick={handleSignOut}
              className="bmt-btn-secondary inline-flex cursor-pointer items-center gap-1.5 px-2.5 py-2 text-xs sm:px-3"
              title="Sign Out"
            >
              <LogOut className="h-4 w-4" />
              <span className="hidden sm:inline font-mono-label text-[10px]">Sign Out</span>
            </button>
          </div>
        </header>

        {/* Page Body */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1600px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  )
}
