import { useState, type FormEvent } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import { AlertCircle, ArrowRight, Eye, EyeOff, Loader2, Lock, Moon, Sun } from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import { useTheme } from '../contexts/ThemeContext'
import { BrandMark } from '../components/BrandMark'
import { isSupabaseConfigured } from '../lib/supabase'

export function LoginPage() {
  const { session, loading, signIn } = useAuth()
  const { theme, toggleTheme } = useTheme()
  const navigate = useNavigate()
  const location = useLocation()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  const from = (location.state as { from?: { pathname?: string } } | null)?.from?.pathname || '/'

  if (!loading && session) {
    return <Navigate to={from} replace />
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setErrorMsg(null)
    setSubmitting(true)
    const { error } = await signIn(email, password)
    setSubmitting(false)
    if (error) {
      setErrorMsg(error)
      return
    }
    navigate(from, { replace: true })
  }

  return (
    <div className="min-h-screen grid lg:grid-cols-2 bg-[var(--bmt-bg)] text-[var(--bmt-text)]">
      {/* Left Brand / Editorial Panel */}
      <div className="hidden lg:flex relative flex-col justify-between border-r border-[var(--bmt-border)] bg-[#0B0B0B] text-[#F4F3EF] p-12 overflow-hidden">
        <div className="grid-hairline pointer-events-none absolute inset-0 opacity-60" />
        <div className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-[#D1FF00]/10 blur-3xl" />
        <div className="pointer-events-none absolute -left-24 bottom-0 h-72 w-72 rounded-full bg-[#D1FF00]/5 blur-3xl" />

        <div className="relative z-10 flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center bg-[#D1FF00]">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path d="M3 17L8.5 7H14.5L11.5 12.5H16.5L13 17H3Z" fill="#0B0B0B" />
              <path d="M16 7H21L18.5 11.5H13.5L16 7Z" fill="#0B0B0B" />
            </svg>
          </div>
          <div className="flex flex-col leading-none">
            <span className="font-display text-2xl font-black tracking-[0.05em] uppercase">
              BIKE MY TRIP
            </span>
            <span className="font-mono-label mt-0.5 text-[9px] text-[#9A9A95]">
              CHN // 155–650CC
            </span>
          </div>
        </div>

        <div className="relative z-10 max-w-md space-y-5">
          <span className="inline-flex items-center gap-2 border border-[#D1FF00]/30 bg-[#D1FF00]/10 px-2.5 py-1 font-mono-label text-[10px] text-[#D1FF00]">
            <Lock className="h-3 w-3" />
            Marshal Control Room
          </span>
          <h1 className="font-display text-6xl font-black uppercase leading-[0.95] tracking-tight">
            Command the Pack.
          </h1>
          <p className="text-sm leading-relaxed text-[#9A9A95]">
            Manage upcoming Chennai rides, rotate private WhatsApp group invites, publish live
            announcement banners, curate the past rides gallery, and export verified rider
            rosters — directly synced with Supabase.
          </p>
        </div>

        <div className="relative z-10 flex items-center justify-between border-t border-[#242424] pt-5 font-mono-label text-[10px] text-[#7A7A75]">
          <span>bikemytrip.in</span>
          <span>Supabase Auth Protected</span>
        </div>
      </div>

      {/* Right Sign-In Form Panel */}
      <div className="relative flex flex-col justify-between p-6 sm:p-10 lg:p-12">
        <div className="flex items-center justify-between">
          <div className="lg:hidden">
            <BrandMark />
          </div>
          <div className="ml-auto">
            <button
              type="button"
              onClick={toggleTheme}
              className="bmt-btn-secondary inline-flex cursor-pointer items-center gap-1.5 px-2.5 py-1.5 text-xs"
              aria-label="Toggle theme"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              <span className="font-mono-label text-[10px]">
                {theme === 'dark' ? 'Light' : 'Dark'}
              </span>
            </button>
          </div>
        </div>

        <div className="mx-auto w-full max-w-sm my-auto py-10">
          <p className="font-mono-label text-[10px] text-[var(--bmt-text-muted)]">
            Admin Sign In
          </p>
          <h2 className="mt-1 font-display text-4xl font-black uppercase tracking-wide">
            Welcome Back
          </h2>
          <p className="mt-1.5 text-sm text-[var(--bmt-text-muted)]">
            Sign in with your Bike My Trip admin credentials.
          </p>

          {!isSupabaseConfigured && (
            <div className="mt-5 flex items-start gap-2.5 border border-amber-500/40 bg-amber-500/10 p-3 text-xs text-amber-700 dark:text-amber-300">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <div>
                <p className="font-semibold">Supabase environment variables missing</p>
                <p className="mt-0.5 opacity-90">
                  Copy <code className="font-mono">.env.example</code> to{' '}
                  <code className="font-mono">.env</code> and set{' '}
                  <code className="font-mono">VITE_SUPABASE_URL</code> and{' '}
                  <code className="font-mono">VITE_SUPABASE_ANON_KEY</code>.
                </p>
              </div>
            </div>
          )}

          {errorMsg && (
            <div className="mt-5 flex items-start gap-2.5 border border-red-500/40 bg-red-500/10 p-3 text-xs text-red-600 dark:text-red-300">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label
                htmlFor="login-email"
                className="block font-mono-label text-[10px] text-[var(--bmt-text-muted)] mb-1.5"
              >
                Email Address
              </label>
              <input
                id="login-email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@bikemytrip.in"
                className="bmt-input w-full px-3.5 py-2.5 text-sm"
              />
            </div>

            <div>
              <label
                htmlFor="login-password"
                className="block font-mono-label text-[10px] text-[var(--bmt-text-muted)] mb-1.5"
              >
                Password
              </label>
              <div className="relative">
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter password"
                  className="bmt-input w-full px-3.5 py-2.5 pr-10 text-sm"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[var(--bmt-text-muted)] hover:text-[var(--bmt-text)]"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="bmt-btn-primary mt-2 flex w-full cursor-pointer items-center justify-center gap-2 px-4 py-3 font-mono-label text-xs"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Signing In...
                </>
              ) : (
                <>
                  Enter Admin Console
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
          </form>
        </div>

        <p className="text-center lg:text-left font-mono-label text-[10px] text-[var(--bmt-text-muted)]">
          Protected Area · Bike My Trip Admin
        </p>
      </div>
    </div>
  )
}
