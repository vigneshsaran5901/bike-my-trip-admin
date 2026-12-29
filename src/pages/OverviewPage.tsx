import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertCircle,
  ArrowUpRight,
  Bike,
  Clock,
  RefreshCw,
  ShieldCheck,
  Users,
} from 'lucide-react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { supabase } from '../lib/supabase'
import type { RideRegistrationRow, RideRow, RideWaitlistRow } from '../types/database'
import { RideStatusBadge } from '../components/StatusBadge'
import { useTheme } from '../contexts/ThemeContext'

export function OverviewPage() {
  const { theme } = useTheme()
  const [rides, setRides] = useState<RideRow[]>([])
  const [registrations, setRegistrations] = useState<RideRegistrationRow[]>([])
  const [waitlist, setWaitlist] = useState<RideWaitlistRow[]>([])
  const [loading, setLoading] = useState(true)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  const loadData = useCallback(async () => {
    setLoading(true)
    setErrorMsg(null)
    try {
      const [ridesRes, regsRes, waitRes] = await Promise.all([
        supabase.from('rides').select('*').order('created_at', { ascending: false }),
        supabase.from('ride_registrations').select('id, ride_id, created_at'),
        supabase.from('ride_waitlist').select('id, ride_id, created_at'),
      ])

      const errors: string[] = []
      if (ridesRes.error) errors.push(`rides: ${ridesRes.error.message}`)
      if (regsRes.error) errors.push(`ride_registrations: ${regsRes.error.message}`)
      if (waitRes.error) errors.push(`ride_waitlist: ${waitRes.error.message}`)

      if (ridesRes.data) setRides(ridesRes.data as RideRow[])
      if (regsRes.data) setRegistrations(regsRes.data as RideRegistrationRow[])
      if (waitRes.data) setWaitlist(waitRes.data as RideWaitlistRow[])

      if (errors.length > 0) {
        setErrorMsg(errors.join(' | '))
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to load dashboard metrics.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadData()
  }, [loadData])

  const metrics = useMemo(() => {
    const totalRides = rides.length
    const openRides = rides.filter(
      (r) => r.status === 'OPEN' || r.status === 'FILLING FAST'
    ).length
    const totalRegistrations = registrations.length
    const totalWaitlist = waitlist.length
    return { totalRides, openRides, totalRegistrations, totalWaitlist }
  }, [rides, registrations, waitlist])

  const regCountByRide = useMemo(() => {
    const map = new Map<string, number>()
    for (const r of registrations) {
      map.set(r.ride_id, (map.get(r.ride_id) ?? 0) + 1)
    }
    return map
  }, [registrations])

  const waitCountByRide = useMemo(() => {
    const map = new Map<string, number>()
    for (const w of waitlist) {
      map.set(w.ride_id, (map.get(w.ride_id) ?? 0) + 1)
    }
    return map
  }, [waitlist])

  const chartData = useMemo(() => {
    return [...rides]
      .reverse()
      .slice(-10)
      .map((ride) => ({
        name: ride.code || ride.title.slice(0, 10),
        title: ride.title,
        registrations: regCountByRide.get(ride.id) ?? 0,
        waitlist: waitCountByRide.get(ride.id) ?? 0,
      }))
  }, [rides, regCountByRide, waitCountByRide])

  const isDark = theme === 'dark'
  const barColor = isDark ? '#D1FF00' : '#111111'
  const waitlistBarColor = isDark ? '#52524E' : '#A8A59B'
  const gridColor = isDark ? 'rgba(255,255,255,0.06)' : 'rgba(17,17,17,0.08)'
  const tickColor = isDark ? '#92928C' : '#5C5C56'

  return (
    <div className="space-y-6">
      {/* Action Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs font-mono-label text-[var(--bmt-text-muted)]">
          Live snapshot across rides, registrations & waitlist
        </p>
        <button
          type="button"
          onClick={loadData}
          disabled={loading}
          className="bmt-btn-secondary inline-flex cursor-pointer items-center gap-2 px-3.5 py-2 font-mono-label text-[11px]"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          Refresh Data
        </button>
      </div>

      {errorMsg && (
        <div className="flex items-start gap-2.5 border border-red-500/40 bg-red-500/10 p-3.5 text-xs text-red-600 dark:text-red-300">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <div>
            <p className="font-semibold">Some tables could not be loaded</p>
            <p className="mt-0.5 opacity-90">{errorMsg}</p>
          </div>
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <KpiCard
          label="Total Rides"
          value={loading ? '—' : metrics.totalRides}
          icon={Bike}
          hint="All cataloged rides"
          accent
        />
        <KpiCard
          label="Open Rides"
          value={loading ? '—' : metrics.openRides}
          icon={ShieldCheck}
          hint="Accepting registrations"
        />
        <KpiCard
          label="Total Registrations"
          value={loading ? '—' : metrics.totalRegistrations}
          icon={Users}
          hint="Verified rider entries"
        />
        <KpiCard
          label="Waitlist Count"
          value={loading ? '—' : metrics.totalWaitlist}
          icon={Clock}
          hint="Queued riders awaiting slots"
        />
      </div>

      {/* Main Analytics Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-5 gap-6">
        {/* Recharts Bar Chart */}
        <section className="bmt-panel xl:col-span-3 flex flex-col">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--bmt-border)] px-5 py-4">
            <div>
              <h2 className="font-display text-2xl font-bold uppercase tracking-wide">
                Registrations Per Ride
              </h2>
              <p className="text-xs text-[var(--bmt-text-muted)]">
                Confirmed registrations compared with waitlist demand
              </p>
            </div>
            <div className="flex items-center gap-4 font-mono-label text-[10px] text-[var(--bmt-text-muted)]">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5" style={{ backgroundColor: barColor }} />
                Registered
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5" style={{ backgroundColor: waitlistBarColor }} />
                Waitlist
              </span>
            </div>
          </div>

          <div className="h-[320px] w-full p-4">
            {loading ? (
              <div className="flex h-full items-center justify-center text-xs font-mono-label text-[var(--bmt-text-muted)]">
                Loading chart...
              </div>
            ) : chartData.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center gap-2 text-center">
                <p className="text-sm text-[var(--bmt-text-muted)]">No rides in database yet.</p>
                <Link
                  to="/rides"
                  className="font-mono-label text-[11px] text-[var(--bmt-accent)] hover:underline"
                >
                  Create your first ride →
                </Link>
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 10, right: 12, left: -16, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                  <XAxis
                    dataKey="name"
                    tick={{ fill: tickColor, fontSize: 11, fontFamily: 'JetBrains Mono' }}
                    axisLine={{ stroke: gridColor }}
                    tickLine={false}
                  />
                  <YAxis
                    allowDecimals={false}
                    tick={{ fill: tickColor, fontSize: 11, fontFamily: 'JetBrains Mono' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    cursor={{ fill: isDark ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.04)' }}
                    contentStyle={{
                      backgroundColor: isDark ? '#151515' : '#FFFFFF',
                      borderColor: isDark ? '#2A2A2A' : '#D4D1C7',
                      borderRadius: '0px',
                      fontSize: '12px',
                      color: isDark ? '#F4F3EF' : '#111111',
                    }}
                    labelFormatter={(_label, payload) => {
                      const row = payload?.[0]?.payload as { name?: string; title?: string } | undefined
                      return row ? `${row.name} — ${row.title}` : ''
                    }}
                  />
                  <Bar
                    dataKey="registrations"
                    name="Registrations"
                    fill={barColor}
                    radius={[2, 2, 0, 0]}
                    maxBarSize={42}
                  />
                  <Bar
                    dataKey="waitlist"
                    name="Waitlist"
                    fill={waitlistBarColor}
                    radius={[2, 2, 0, 0]}
                    maxBarSize={42}
                  />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </section>

        {/* Slot Fill Tracker */}
        <section className="bmt-panel xl:col-span-2 flex flex-col">
          <div className="flex items-center justify-between border-b border-[var(--bmt-border)] px-5 py-4">
            <div>
              <h2 className="font-display text-2xl font-bold uppercase tracking-wide">
                Slot Fill Tracking
              </h2>
              <p className="text-xs text-[var(--bmt-text-muted)]">
                Taken vs. remaining capacity
              </p>
            </div>
            <Link
              to="/rides"
              className="inline-flex items-center gap-1 font-mono-label text-[10px] text-[var(--bmt-text-muted)] hover:text-[var(--bmt-text)]"
            >
              Manage
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="flex-1 divide-y divide-[var(--bmt-border-subtle)] overflow-y-auto max-h-[320px]">
            {loading ? (
              <div className="p-6 text-center text-xs font-mono-label text-[var(--bmt-text-muted)]">
                Loading capacity...
              </div>
            ) : rides.length === 0 ? (
              <div className="p-6 text-center text-sm text-[var(--bmt-text-muted)]">
                No rides to track yet.
              </div>
            ) : (
              rides.map((ride) => {
                const total = Math.max(0, Number(ride.total_slots) || 0)
                const remaining = Math.max(0, Math.min(total, Number(ride.slots_remaining) || 0))
                const taken = Math.max(0, total - remaining)
                const pct = total > 0 ? Math.round((taken / total) * 100) : 0
                const regCount = regCountByRide.get(ride.id) ?? 0

                return (
                  <div key={ride.id} className="px-5 py-3.5 space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-[11px] font-semibold text-[var(--bmt-text-muted)]">
                            {ride.code}
                          </span>
                          <RideStatusBadge status={ride.status} />
                        </div>
                        <p className="mt-0.5 truncate text-sm font-medium text-[var(--bmt-text)]">
                          {ride.title}
                        </p>
                      </div>
                      <span className="font-mono text-sm font-bold text-[var(--bmt-text)] shrink-0">
                        {pct}%
                      </span>
                    </div>

                    <div className="h-2 w-full overflow-hidden bg-[var(--bmt-bg-subtle)] border border-[var(--bmt-border-subtle)]">
                      <div
                        className="h-full transition-all duration-300"
                        style={{
                          width: `${pct}%`,
                          backgroundColor:
                            pct >= 90
                              ? '#EF4444'
                              : isDark
                              ? '#D1FF00'
                              : '#111111',
                        }}
                      />
                    </div>

                    <div className="flex items-center justify-between font-mono-label text-[10px] text-[var(--bmt-text-muted)]">
                      <span>
                        {taken} taken · {remaining} left (of {total})
                      </span>
                      <span>{regCount} reg</span>
                    </div>
                  </div>
                )
              })
            )}
          </div>
        </section>
      </div>
    </div>
  )
}

function KpiCard({
  label,
  value,
  hint,
  icon: Icon,
  accent = false,
}: {
  label: string
  value: number | string
  hint: string
  icon: typeof Bike
  accent?: boolean
}) {
  return (
    <div
      className={`bmt-panel relative overflow-hidden p-5 ${
        accent ? 'border-t-2 border-t-[var(--bmt-accent)]' : ''
      }`}
    >
      <div className="flex items-start justify-between">
        <p className="font-mono-label text-[10px] text-[var(--bmt-text-muted)]">{label}</p>
        <div
          className={`flex h-8 w-8 items-center justify-center border ${
            accent
              ? 'border-[var(--bmt-accent)]/40 bg-[var(--bmt-accent)]/10 text-[var(--bmt-accent)]'
              : 'border-[var(--bmt-border)] bg-[var(--bmt-bg-subtle)] text-[var(--bmt-text-muted)]'
          }`}
        >
          <Icon className="h-4 w-4" />
        </div>
      </div>
      <p className="mt-3 font-display text-5xl font-black leading-none tracking-tight text-[var(--bmt-text)]">
        {value}
      </p>
      <p className="mt-2 text-xs text-[var(--bmt-text-muted)]">{hint}</p>
    </div>
  )
}
