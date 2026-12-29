import { useCallback, useEffect, useState } from 'react'
import {
  AlertCircle,
  Calendar,
  Camera,
  Image as ImageIcon,
  MapPin,
  Pencil,
  Plus,
  RefreshCw,
  Trash2,
} from 'lucide-react'
import { supabase } from '../lib/supabase'
import type { PastRideRow } from '../types/database'
import { normalizeStringArray } from '../lib/utils'
import { PastRideModal } from '../components/PastRideModal'
import { ConfirmModal } from '../components/ConfirmModal'
import { useToast } from '../contexts/ToastContext'

export function PastRidesPage() {
  const [entries, setEntries] = useState<PastRideRow[]>([])
  const [loading, setLoading] = useState(true)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  const [modalOpen, setModalOpen] = useState(false)
  const [editingEntry, setEditingEntry] = useState<PastRideRow | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<PastRideRow | null>(null)
  const [deleting, setDeleting] = useState(false)

  const toast = useToast()

  const loadEntries = useCallback(async () => {
    setLoading(true)
    setErrorMsg(null)
    try {
      const { data, error } = await supabase
        .from('past_rides')
        .select('*')
        .order('created_at', { ascending: false })
      if (error) throw error
      setEntries((data ?? []) as PastRideRow[])
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to load past rides gallery.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadEntries()
  }, [loadEntries])

  const handleDelete = async () => {
    if (!deleteTarget) return
    setDeleting(true)
    try {
      const { error } = await supabase
        .from('past_rides')
        .delete()
        .eq('id', deleteTarget.id)
      if (error) throw error
      toast.success('Past ride removed', `"${deleteTarget.title}" deleted from showcase.`)
      setDeleteTarget(null)
      await loadEntries()
    } catch (err) {
      toast.error('Delete failed', err instanceof Error ? err.message : 'Could not delete entry.')
    } finally {
      setDeleting(false)
    }
  }

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="font-mono-label text-[10px] text-[var(--bmt-text-muted)]">
          {entries.length} showcase entr{entries.length === 1 ? 'y' : 'ies'} in past_rides
        </p>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={loadEntries}
            disabled={loading}
            className="bmt-btn-secondary cursor-pointer p-2"
            title="Refresh gallery"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
          <button
            type="button"
            onClick={() => {
              setEditingEntry(null)
              setModalOpen(true)
            }}
            className="bmt-btn-primary inline-flex cursor-pointer items-center gap-2 px-4 py-2 font-mono-label text-xs"
          >
            <Plus className="h-4 w-4" />
            Add Past Ride
          </button>
        </div>
      </div>

      {errorMsg && (
        <div className="flex items-start gap-2.5 border border-red-500/40 bg-red-500/10 p-3.5 text-xs text-red-600 dark:text-red-300">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {loading ? (
        <div className="bmt-panel p-12 text-center font-mono-label text-xs text-[var(--bmt-text-muted)]">
          Loading gallery entries...
        </div>
      ) : entries.length === 0 ? (
        <div className="bmt-panel p-12 text-center space-y-3">
          <Camera className="mx-auto h-7 w-7 text-[var(--bmt-text-muted)] opacity-50" />
          <p className="text-sm text-[var(--bmt-text-muted)]">
            No past ride showcases yet. Upload your first ride recap and photos to the Ridepics bucket.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {entries.map((entry) => {
            const imgs = normalizeStringArray(entry.images)
            const cover = imgs[0]
            return (
              <article key={entry.id} className="bmt-panel flex flex-col overflow-hidden">
                <div className="relative aspect-[16/10] overflow-hidden bg-[var(--bmt-bg-subtle)]">
                  {cover ? (
                    <img
                      src={cover}
                      alt={entry.title}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center text-[var(--bmt-text-muted)]">
                      <ImageIcon className="h-8 w-8 opacity-40" />
                    </div>
                  )}
                  <span className="absolute right-2.5 top-2.5 inline-flex items-center gap-1 bg-[#0B0B0B]/85 px-2 py-0.5 font-mono-label text-[10px] font-semibold text-[#F4F3EF]">
                    <Camera className="h-3 w-3 text-[#D1FF00]" />
                    {imgs.length} photo{imgs.length === 1 ? '' : 's'}
                  </span>
                </div>

                {imgs.length > 1 && (
                  <div className="grid grid-cols-4 gap-px bg-[var(--bmt-border)] border-t border-b border-[var(--bmt-border)]">
                    {imgs.slice(1, 5).map((imgUrl, idx) => (
                      <div key={idx} className="aspect-[4/3] bg-[var(--bmt-bg-subtle)] overflow-hidden relative">
                        <img
                          src={imgUrl}
                          alt={`${entry.title} thumbnail ${idx + 2}`}
                          className="h-full w-full object-cover"
                        />
                        {idx === 3 && imgs.length > 5 && (
                          <div className="absolute inset-0 flex items-center justify-center bg-black/65 font-mono text-xs font-bold text-white">
                            +{imgs.length - 5}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}

                <div className="flex flex-1 flex-col p-4 space-y-2.5">
                  <h3 className="font-display text-2xl font-bold uppercase tracking-wide leading-tight">
                    {entry.title}
                  </h3>

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[var(--bmt-text-muted)]">
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="h-3.5 w-3.5" />
                      {entry.date}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5" />
                      {entry.location}
                    </span>
                  </div>

                  {entry.details && (
                    <p className="text-xs leading-relaxed text-[var(--bmt-text-muted)] line-clamp-3">
                      {entry.details}
                    </p>
                  )}

                  <div className="mt-auto flex items-center justify-end gap-2 pt-3 border-t border-[var(--bmt-border-subtle)]">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingEntry(entry)
                        setModalOpen(true)
                      }}
                      className="bmt-btn-secondary inline-flex cursor-pointer items-center gap-1.5 px-3 py-1.5 font-mono-label text-[10px]"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(entry)}
                      className="border border-[var(--bmt-border)] p-1.5 text-[var(--bmt-text-muted)] hover:border-red-500/40 hover:bg-red-500/10 hover:text-red-500 cursor-pointer"
                      title="Delete showcase"
                      aria-label={`Delete ${entry.title}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </article>
            )
          })}
        </div>
      )}

      <PastRideModal
        open={modalOpen}
        editingEntry={editingEntry}
        onClose={() => setModalOpen(false)}
        onSaved={loadEntries}
      />

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Showcase Entry?"
        description={
          deleteTarget
            ? `This will remove "${deleteTarget.title}" from the past_rides table so it no longer appears on bikemytrip.in.`
            : ''
        }
        confirmLabel="Delete"
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  )
}
