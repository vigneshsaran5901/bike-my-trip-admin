import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  AlertCircle,
  LayoutGrid,
  List,
  MessageCircle,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  MapPin,
  Calendar,
} from 'lucide-react'
import { supabase } from '../lib/supabase'
import type { RidePrivateLinkRow, RideRow, RideWithLink } from '../types/database'
import {
  RideStatusBadge,
  RideTypeBadge,
  WhatsAppIndicator,
} from '../components/StatusBadge'
import { RideModal } from '../components/RideModal'
import { WhatsAppLinkModal } from '../components/WhatsAppLinkModal'
import { ConfirmModal } from '../components/ConfirmModal'
import { useToast } from '../contexts/ToastContext'

export function RidesPage() {
  const [rides, setRides] = useState<RideWithLink[]>([])
  const [loading, setLoading] = useState(true)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [viewMode, setViewMode] = useState<'table' | 'grid'>('table')

  const [rideModalOpen, setRideModalOpen] = useState(false)
  const [editingRide, setEditingRide] = useState<RideWithLink | null>(null)
  const [waModalRide, setWaModalRide] = useState<RideWithLink | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<RideWithLink | null>(null)
  const [deleting, setDeleting] = useState(false)

  const toast = useToast()

  const loadRides = useCallback(async () => {
    setLoading(true)
    setErrorMsg(null)
    try {
      const [ridesRes, linksRes] = await Promise.all([
        supabase.from('rides').select('*').order('created_at', { ascending: false }),
        supabase.from('ride_private_links').select('ride_id, whatsapp_invite_url, updated_at'),
      ])

      if (ridesRes.error) throw ridesRes.error

      const linkMap = new Map<string, RidePrivateLinkRow>()
      if (!linksRes.error && linksRes.data) {
        for (const row of linksRes.data as RidePrivateLinkRow[]) {
          linkMap.set(row.ride_id, row)
        }
      } else if (linksRes.error) {
        setErrorMsg(
          `Could not read ride_private_links: ${linksRes.error.message}. Check your RLS policy.`
        )
      }

      const merged: RideWithLink[] = ((ridesRes.data ?? []) as RideRow[]).map((ride) => {
        const link = linkMap.get(ride.id)
        return {
          ...ride,
          whatsapp_invite_url: link?.whatsapp_invite_url ?? null,
          whatsapp_updated_at: link?.updated_at ?? null,
        }
      })

      setRides(merged)
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to load rides.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadRides()
  }, [loadRides])

  const filteredRides = useMemo(() => {
    const q = search.trim().toLowerCase()
    return rides.filter((ride) => {
      if (statusFilter !== 'ALL' && ride.status.toUpperCase() !== statusFilter) {
        return false
      }
      if (!q) return true
      return (
        ride.title.toLowerCase().includes(q) ||
        ride.code.toLowerCase().includes(q) ||
        ride.id.toLowerCase().includes(q) ||
        (ride.route ?? '').toLowerCase().includes(q)
      )
    })
  }, [rides, search, statusFilter])

  const openAdd = () => {
    setEditingRide(null)
    setRideModalOpen(true)
  }

  const openEdit = (ride: RideWithLink) => {
    setEditingRide(ride)
    setRideModalOpen(true)
  }

  const confirmDelete = async () => {
    if (!deleteTarget) return
    setDeleting(true)
    try {
      // Explicitly remove the linked private WhatsApp row first, then the ride row
      const { error: linkErr } = await supabase
        .from('ride_private_links')
        .delete()
        .eq('ride_id', deleteTarget.id)
      if (linkErr) {
        throw new Error(`Failed deleting private link: ${linkErr.message}`)
      }

      const { error: rideErr } = await supabase
        .from('rides')
        .delete()
        .eq('id', deleteTarget.id)
      if (rideErr) throw rideErr

      toast.success('Ride deleted', `${deleteTarget.code} and its WhatsApp link were removed.`)
      setDeleteTarget(null)
      await loadRides()
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to delete ride.'
      toast.error('Delete failed', msg)
    } finally {
      setDeleting(false)
    }
  }

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-1 flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
          <div className="relative flex-1 max-w-md">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--bmt-text-muted)]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search code, title, route..."
              className="bmt-input w-full pl-9 pr-3 py-2 text-sm"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="bmt-input px-3 py-2 text-sm sm:w-44"
            aria-label="Filter rides by status"
          >
            <option value="ALL">All Statuses</option>
            <option value="OPEN">OPEN</option>
            <option value="CLOSED">CLOSED</option>
            <option value="FILLING FAST">FILLING FAST</option>
            <option value="WAITLIST">WAITLIST</option>
          </select>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex border border-[var(--bmt-border)]">
            <button
              type="button"
              onClick={() => setViewMode('table')}
              className={`p-2 cursor-pointer ${
                viewMode === 'table'
                  ? 'bg-[var(--bmt-accent)] text-[var(--bmt-accent-text)]'
                  : 'text-[var(--bmt-text-muted)] hover:text-[var(--bmt-text)]'
              }`}
              title="Table view"
              aria-label="Table view"
            >
              <List className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              className={`p-2 cursor-pointer ${
                viewMode === 'grid'
                  ? 'bg-[var(--bmt-accent)] text-[var(--bmt-accent-text)]'
                  : 'text-[var(--bmt-text-muted)] hover:text-[var(--bmt-text)]'
              }`}
              title="Grid view"
              aria-label="Grid view"
            >
              <LayoutGrid className="h-4 w-4" />
            </button>
          </div>

          <button
            type="button"
            onClick={loadRides}
            disabled={loading}
            className="bmt-btn-secondary cursor-pointer p-2"
            title="Refresh rides"
            aria-label="Refresh rides"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          </button>

          <button
            type="button"
            onClick={openAdd}
            className="bmt-btn-primary inline-flex cursor-pointer items-center gap-2 px-4 py-2 font-mono-label text-xs"
          >
            <Plus className="h-4 w-4" />
            Add Ride
          </button>
        </div>
      </div>

      {errorMsg && (
        <div className="flex items-start gap-2.5 border border-amber-500/40 bg-amber-500/10 p-3.5 text-xs text-amber-700 dark:text-amber-300">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {loading ? (
        <div className="bmt-panel p-12 text-center font-mono-label text-xs text-[var(--bmt-text-muted)]">
          Loading rides catalog...
        </div>
      ) : filteredRides.length === 0 ? (
        <div className="bmt-panel p-12 text-center space-y-3">
          <p className="text-sm text-[var(--bmt-text-muted)]">
            {rides.length === 0
              ? 'No rides found in your database yet.'
              : 'No rides match your current search or filter.'}
          </p>
          {rides.length === 0 && (
            <button
              type="button"
              onClick={openAdd}
              className="bmt-btn-primary inline-flex cursor-pointer items-center gap-2 px-4 py-2 font-mono-label text-xs"
            >
              <Plus className="h-4 w-4" /> Add First Ride
            </button>
          )}
        </div>
      ) : viewMode === 'table' ? (
        <div className="bmt-panel overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[860px] text-left border-collapse">
              <thead>
                <tr className="border-b border-[var(--bmt-border)] bg-[var(--bmt-bg-subtle)] font-mono-label text-[10px] text-[var(--bmt-text-muted)]">
                  <th className="px-4 py-3 font-semibold">Ride</th>
                  <th className="px-4 py-3 font-semibold">Schedule</th>
                  <th className="px-4 py-3 font-semibold">Type</th>
                  <th className="px-4 py-3 font-semibold">Slots</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 font-semibold">WhatsApp Link</th>
                  <th className="px-4 py-3 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--bmt-border-subtle)] text-sm">
                {filteredRides.map((ride) => (
                  <tr
                    key={ride.id}
                    className="hover:bg-[var(--bmt-card-hover)] transition-colors"
                  >
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="h-11 w-16 shrink-0 overflow-hidden border border-[var(--bmt-border)] bg-[var(--bmt-bg-subtle)]">
                          {ride.image && (
                            <img
                              src={ride.image}
                              alt={ride.title}
                              className="h-full w-full object-cover"
                            />
                          )}
                        </div>
                        <div className="min-w-0">
                          <span className="font-mono text-[10px] font-semibold text-[var(--bmt-text-muted)]">
                            {ride.code}
                          </span>
                          <p className="font-medium text-[var(--bmt-text)] truncate max-w-[240px]">
                            {ride.title}
                          </p>
                          <p className="text-xs text-[var(--bmt-text-muted)] truncate max-w-[240px]">
                            {ride.distance_km} km · {ride.difficulty}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <p className="text-xs font-medium text-[var(--bmt-text)]">{ride.date}</p>
                      <p className="font-mono text-[11px] text-[var(--bmt-text-muted)]">
                        {ride.flag_off_time}
                      </p>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <RideTypeBadge type={ride.ride_type} price={ride.price_inr} />
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap font-mono text-xs">
                      <span className="font-bold text-[var(--bmt-text)]">
                        {ride.slots_remaining}
                      </span>
                      <span className="text-[var(--bmt-text-muted)]"> / {ride.total_slots} left</span>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <RideStatusBadge status={ride.status} />
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <WhatsAppIndicator hasLink={Boolean(ride.whatsapp_invite_url)} />
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => setWaModalRide(ride)}
                          className="bmt-btn-secondary inline-flex cursor-pointer items-center gap-1 px-2.5 py-1.5 font-mono-label text-[10px]"
                          title="Update WhatsApp Link"
                        >
                          <MessageCircle className="h-3.5 w-3.5 text-emerald-600 dark:text-[#D1FF00]" />
                          WA Link
                        </button>
                        <button
                          type="button"
                          onClick={() => openEdit(ride)}
                          className="bmt-btn-secondary cursor-pointer p-1.5"
                          title="Edit ride"
                          aria-label={`Edit ${ride.title}`}
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(ride)}
                          className="border border-[var(--bmt-border)] p-1.5 text-[var(--bmt-text-muted)] hover:border-red-500/40 hover:bg-red-500/10 hover:text-red-500 cursor-pointer transition-colors"
                          title="Delete ride"
                          aria-label={`Delete ${ride.title}`}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filteredRides.map((ride) => (
            <article key={ride.id} className="bmt-panel flex flex-col overflow-hidden">
              <div className="relative aspect-[16/9] overflow-hidden bg-[var(--bmt-bg-subtle)]">
                {ride.image && (
                  <img
                    src={ride.image}
                    alt={ride.title}
                    className="h-full w-full object-cover"
                  />
                )}
                <div className="absolute left-3 top-3 flex items-center gap-1.5">
                  <span className="bg-[#0B0B0B]/85 px-2 py-0.5 font-mono-label text-[10px] font-bold text-[#F4F3EF]">
                    {ride.code}
                  </span>
                  <RideStatusBadge status={ride.status} />
                </div>
              </div>

              <div className="flex flex-1 flex-col p-4 space-y-3">
                <div>
                  <h3 className="font-display text-2xl font-bold uppercase tracking-wide leading-tight">
                    {ride.title}
                  </h3>
                  <p className="text-xs text-[var(--bmt-text-muted)] line-clamp-1 mt-0.5">
                    {ride.subtitle}
                  </p>
                </div>

                <div className="space-y-1 text-xs text-[var(--bmt-text-muted)]">
                  <p className="flex items-center gap-1.5">
                    <Calendar className="h-3.5 w-3.5 shrink-0" />
                    {ride.date} · {ride.flag_off_time}
                  </p>
                  <p className="flex items-center gap-1.5 truncate">
                    <MapPin className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">{ride.route}</span>
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[var(--bmt-border-subtle)]">
                  <div className="flex items-center gap-2">
                    <RideTypeBadge type={ride.ride_type} price={ride.price_inr} />
                    <span className="font-mono text-[11px] text-[var(--bmt-text)]">
                      {ride.slots_remaining}/{ride.total_slots} left
                    </span>
                  </div>
                  <WhatsAppIndicator hasLink={Boolean(ride.whatsapp_invite_url)} />
                </div>

                <div className="mt-auto flex items-center gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setWaModalRide(ride)}
                    className="bmt-btn-secondary flex-1 inline-flex cursor-pointer items-center justify-center gap-1.5 px-3 py-2 font-mono-label text-[10px]"
                  >
                    <MessageCircle className="h-3.5 w-3.5 text-emerald-600 dark:text-[#D1FF00]" />
                    Update WA Link
                  </button>
                  <button
                    type="button"
                    onClick={() => openEdit(ride)}
                    className="bmt-btn-secondary cursor-pointer p-2"
                    title="Edit ride"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(ride)}
                    className="border border-[var(--bmt-border)] p-2 text-[var(--bmt-text-muted)] hover:border-red-500/40 hover:bg-red-500/10 hover:text-red-500 cursor-pointer"
                    title="Delete ride"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Modals */}
      <RideModal
        open={rideModalOpen}
        editingRide={editingRide}
        onClose={() => setRideModalOpen(false)}
        onSaved={loadRides}
      />

      <WhatsAppLinkModal
        ride={waModalRide}
        onClose={() => setWaModalRide(null)}
        onSaved={loadRides}
      />

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Ride?"
        description={
          deleteTarget
            ? `This will permanently delete "${deleteTarget.title}" (${deleteTarget.code}) and remove its linked row in ride_private_links. Existing registrations referencing this ride may block deletion unless cascading is configured.`
            : ''
        }
        confirmLabel="Delete Ride"
        loading={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  )
}
