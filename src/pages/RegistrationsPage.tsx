import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  AlertCircle,
  Clock,
  Download,
  RefreshCw,
  Search,
  Users,
} from 'lucide-react'
import { supabase } from '../lib/supabase'
import type { RideRegistrationRow, RideRow, RideWaitlistRow } from '../types/database'
import {
  exportToCsv,
  formatTimestamp,
  getRiderBikeSummary,
  getRiderName,
  getRiderPhone,
} from '../lib/utils'
import { PaymentStatusBadge } from '../components/StatusBadge'
import { useToast } from '../contexts/ToastContext'

type TabMode = 'registrations' | 'waitlist'

export function RegistrationsPage() {
  const [rides, setRides] = useState<RideRow[]>([])
  const [registrations, setRegistrations] = useState<RideRegistrationRow[]>([])
  const [waitlist, setWaitlist] = useState<RideWaitlistRow[]>([])
  const [selectedRideId, setSelectedRideId] = useState<string>('')
  const [tab, setTab] = useState<TabMode>('registrations')
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const toast = useToast()

  const loadData = useCallback(async () => {
    setLoading(true)
    setErrorMsg(null)
    try {
      const [ridesRes, regsRes, waitRes] = await Promise.all([
        supabase.from('rides').select('*').order('created_at', { ascending: false }),
        supabase
          .from('ride_registrations')
          .select('*')
          .order('created_at', { ascending: false }),
        supabase
          .from('ride_waitlist')
          .select('*')
          .order('created_at', { ascending: false }),
      ])

      const errors: string[] = []
      if (ridesRes.error) errors.push(`rides: ${ridesRes.error.message}`)
      if (regsRes.error) errors.push(`ride_registrations: ${regsRes.error.message}`)
      if (waitRes.error) errors.push(`ride_waitlist: ${waitRes.error.message}`)

      const loadedRides = (ridesRes.data ?? []) as RideRow[]
      setRides(loadedRides)
      setRegistrations((regsRes.data ?? []) as RideRegistrationRow[])
      setWaitlist((waitRes.data ?? []) as RideWaitlistRow[])

      // Default to latest ride on initial load
      setSelectedRideId((prev) => {
        if (prev) return prev
        return loadedRides[0]?.id ?? 'ALL'
      })

      if (errors.length > 0) setErrorMsg(errors.join(' | '))
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to load registrations.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadData()
  }, [loadData])

  const rideMap = useMemo(() => {
    const map = new Map<string, RideRow>()
    for (const r of rides) map.set(r.id, r)
    return map
  }, [rides])

  const filteredRegistrations = useMemo(() => {
    const q = search.trim().toLowerCase()
    return registrations.filter((row) => {
      if (selectedRideId && selectedRideId !== 'ALL' && row.ride_id !== selectedRideId) {
        return false
      }
      if (!q) return true
      const name = getRiderName(row).toLowerCase()
      const phone = getRiderPhone(row).toLowerCase()
      return name.includes(q) || phone.includes(q)
    })
  }, [registrations, selectedRideId, search])

  const filteredWaitlist = useMemo(() => {
    const q = search.trim().toLowerCase()
    return waitlist.filter((row) => {
      if (selectedRideId && selectedRideId !== 'ALL' && row.ride_id !== selectedRideId) {
        return false
      }
      if (!q) return true
      const name = getRiderName(row).toLowerCase()
      const phone = getRiderPhone(row).toLowerCase()
      return name.includes(q) || phone.includes(q)
    })
  }, [waitlist, selectedRideId, search])

  const handleExportCsv = () => {
    const selectedRide = rideMap.get(selectedRideId)
    const slug = selectedRide ? selectedRide.code.toLowerCase() : 'all-rides'

    if (tab === 'registrations') {
      if (filteredRegistrations.length === 0) {
        toast.info('Nothing to export', 'No matching registrations found.')
        return
      }
      exportToCsv(
        `bmt-registrations-${slug}-${new Date().toISOString().slice(0, 10)}.csv`,
        [
          'Pass ID',
          'Ride Code',
          'Ride Title',
          'Rider Name',
          'Phone',
          'Bike / Details',
          'Blood Group',
          'Emergency Contact',
          'Emergency Phone',
          'Payment Status',
          'Payment Method',
          'UTR / Ref',
          'Registered At',
        ],
        filteredRegistrations.map((row) => {
          const ride = rideMap.get(row.ride_id)
          return [
            row.pass_id ?? '',
            ride?.code ?? row.ride_id,
            ride?.title ?? '',
            getRiderName(row),
            getRiderPhone(row),
            getRiderBikeSummary(row),
            row.blood_group ?? '',
            row.emergency_contact_name ?? '',
            row.emergency_contact_phone ?? '',
            row.payment_status ?? '',
            row.payment_method ?? '',
            row.utr_number ?? row.payment_reference ?? '',
            row.created_at ?? '',
          ]
        })
      )
      toast.success('CSV exported', `${filteredRegistrations.length} registration(s) downloaded.`)
    } else {
      if (filteredWaitlist.length === 0) {
        toast.info('Nothing to export', 'No matching waitlist entries found.')
        return
      }
      exportToCsv(
        `bmt-waitlist-${slug}-${new Date().toISOString().slice(0, 10)}.csv`,
        ['Ride Code', 'Ride Title', 'Rider Name', 'Phone', 'Bike / Details', 'Joined At'],
        filteredWaitlist.map((row) => {
          const ride = rideMap.get(row.ride_id)
          return [
            ride?.code ?? row.ride_id,
            ride?.title ?? '',
            getRiderName(row),
            getRiderPhone(row),
            getRiderBikeSummary(row),
            row.created_at ?? '',
          ]
        })
      )
      toast.success('CSV exported', `${filteredWaitlist.length} waitlist entr(ies) downloaded.`)
    }
  }

  return (
    <div className="space-y-5">
      {/* Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--bmt-border)]">
        <div className="flex">
          <button
            type="button"
            onClick={() => setTab('registrations')}
            className={`inline-flex cursor-pointer items-center gap-2 border-b-2 px-4 py-3 font-mono-label text-[11px] font-semibold transition-colors ${
              tab === 'registrations'
                ? 'border-[var(--bmt-accent)] text-[var(--bmt-text)]'
                : 'border-transparent text-[var(--bmt-text-muted)] hover:text-[var(--bmt-text)]'
            }`}
          >
            <Users className="h-3.5 w-3.5" />
            Registered Riders ({filteredRegistrations.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('waitlist')}
            className={`inline-flex cursor-pointer items-center gap-2 border-b-2 px-4 py-3 font-mono-label text-[11px] font-semibold transition-colors ${
              tab === 'waitlist'
                ? 'border-[var(--bmt-accent)] text-[var(--bmt-text)]'
                : 'border-transparent text-[var(--bmt-text-muted)] hover:text-[var(--bmt-text)]'
            }`}
          >
            <Clock className="h-3.5 w-3.5" />
            Waitlist ({filteredWaitlist.length})
          </button>
        </div>
        <span className="pb-2 font-mono-label text-[10px] text-[var(--bmt-text-muted)]">
          Read-only View
        </span>
      </div>

      {/* Filters Toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-1 flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
          <select
            value={selectedRideId}
            onChange={(e) => setSelectedRideId(e.target.value)}
            className="bmt-input px-3 py-2 text-sm sm:w-80"
            aria-label="Filter by ride"
          >
            <option value="ALL">All Rides ({rides.length})</option>
            {rides.map((ride, idx) => (
              <option key={ride.id} value={ride.id}>
                {ride.code} — {ride.title}
                {idx === 0 ? ' (Latest)' : ''}
              </option>
            ))}
          </select>

          <div className="relative flex-1 max-w-md">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--bmt-text-muted)]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search rider name or phone..."
              className="bmt-input w-full pl-9 pr-3 py-2 text-sm"
            />
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={loadData}
            disabled={loading}
            className="bmt-btn-secondary cursor-pointer p-2"
            title="Refresh list"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={loading}
            className="bmt-btn-primary inline-flex cursor-pointer items-center gap-2 px-4 py-2 font-mono-label text-xs"
          >
            <Download className="h-4 w-4" />
            Export CSV
          </button>
        </div>
      </div>

      {errorMsg && (
        <div className="flex items-start gap-2.5 border border-red-500/40 bg-red-500/10 p-3.5 text-xs text-red-600 dark:text-red-300">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Table */}
      {loading ? (
        <div className="bmt-panel p-12 text-center font-mono-label text-xs text-[var(--bmt-text-muted)]">
          Loading {tab}...
        </div>
      ) : tab === 'registrations' ? (
        filteredRegistrations.length === 0 ? (
          <div className="bmt-panel p-12 text-center text-sm text-[var(--bmt-text-muted)]">
            No registered riders match the selected ride and search query.
          </div>
        ) : (
          <div className="bmt-panel overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[880px] text-left border-collapse">
                <thead>
                  <tr className="border-b border-[var(--bmt-border)] bg-[var(--bmt-bg-subtle)] font-mono-label text-[10px] text-[var(--bmt-text-muted)]">
                    <th className="px-4 py-3 font-semibold">Rider</th>
                    <th className="px-4 py-3 font-semibold">Phone</th>
                    <th className="px-4 py-3 font-semibold">Bike / Details</th>
                    <th className="px-4 py-3 font-semibold">Ride</th>
                    <th className="px-4 py-3 font-semibold">Safety</th>
                    <th className="px-4 py-3 font-semibold">Status</th>
                    <th className="px-4 py-3 font-semibold">Registered</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--bmt-border-subtle)] text-sm">
                  {filteredRegistrations.map((row) => {
                    const ride = rideMap.get(row.ride_id)
                    return (
                      <tr
                        key={row.id}
                        className="hover:bg-[var(--bmt-card-hover)] transition-colors"
                      >
                        <td className="px-4 py-3">
                          <p className="font-medium text-[var(--bmt-text)]">{getRiderName(row)}</p>
                          {row.pass_id && (
                            <p className="font-mono text-[10px] text-[var(--bmt-text-muted)]">
                              {row.pass_id}
                            </p>
                          )}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap font-mono text-xs text-[var(--bmt-text)]">
                          {getRiderPhone(row)}
                        </td>
                        <td className="px-4 py-3 text-xs text-[var(--bmt-text)]">
                          {getRiderBikeSummary(row)}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <span className="font-mono text-[11px] font-semibold text-[var(--bmt-text)]">
                            {ride?.code ?? row.ride_id}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-xs text-[var(--bmt-text-muted)]">
                          {row.blood_group ? (
                            <span className="font-mono font-semibold text-[var(--bmt-text)] mr-2">
                              {row.blood_group}
                            </span>
                          ) : null}
                          {row.emergency_contact_name && (
                            <span>
                              {row.emergency_contact_name}
                              {row.emergency_contact_phone ? ` (${row.emergency_contact_phone})` : ''}
                            </span>
                          )}
                          {!row.blood_group && !row.emergency_contact_name && '—'}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <PaymentStatusBadge status={row.payment_status} />
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap font-mono text-[11px] text-[var(--bmt-text-muted)]">
                          {formatTimestamp(row.created_at)}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )
      ) : filteredWaitlist.length === 0 ? (
        <div className="bmt-panel p-12 text-center text-sm text-[var(--bmt-text-muted)]">
          No waitlist entries match the selected ride and search query.
        </div>
      ) : (
        <div className="bmt-panel overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[700px] text-left border-collapse">
              <thead>
                <tr className="border-b border-[var(--bmt-border)] bg-[var(--bmt-bg-subtle)] font-mono-label text-[10px] text-[var(--bmt-text-muted)]">
                  <th className="px-4 py-3 font-semibold">Rider Name</th>
                  <th className="px-4 py-3 font-semibold">Phone</th>
                  <th className="px-4 py-3 font-semibold">Bike / Details</th>
                  <th className="px-4 py-3 font-semibold">Ride</th>
                  <th className="px-4 py-3 font-semibold">Joined Waitlist</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--bmt-border-subtle)] text-sm">
                {filteredWaitlist.map((row) => {
                  const ride = rideMap.get(row.ride_id)
                  return (
                    <tr
                      key={row.id}
                      className="hover:bg-[var(--bmt-card-hover)] transition-colors"
                    >
                      <td className="px-4 py-3 font-medium text-[var(--bmt-text)]">
                        {getRiderName(row)}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap font-mono text-xs text-[var(--bmt-text)]">
                        {getRiderPhone(row)}
                      </td>
                      <td className="px-4 py-3 text-xs text-[var(--bmt-text)]">
                        {getRiderBikeSummary(row)}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap font-mono text-[11px] font-semibold text-[var(--bmt-text)]">
                        {ride?.code ?? row.ride_id}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap font-mono text-[11px] text-[var(--bmt-text-muted)]">
                        {formatTimestamp(row.created_at)}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}
