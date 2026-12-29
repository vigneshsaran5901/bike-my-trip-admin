import { useCallback, useEffect, useState } from 'react'
import {
  AlertCircle,
  ExternalLink,
  Megaphone,
  Pencil,
  Plus,
  RefreshCw,
  Trash2,
} from 'lucide-react'
import { supabase } from '../lib/supabase'
import type { AnnouncementRow } from '../types/database'
import { formatTimestamp } from '../lib/utils'
import { AnnouncementModal } from '../components/AnnouncementModal'
import { ConfirmModal } from '../components/ConfirmModal'
import { useToast } from '../contexts/ToastContext'

export function AnnouncementsPage() {
  const [items, setItems] = useState<AnnouncementRow[]>([])
  const [loading, setLoading] = useState(true)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [togglingId, setTogglingId] = useState<string | null>(null)

  const [modalOpen, setModalOpen] = useState(false)
  const [editingItem, setEditingItem] = useState<AnnouncementRow | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<AnnouncementRow | null>(null)
  const [deleting, setDeleting] = useState(false)

  const toast = useToast()

  const loadAnnouncements = useCallback(async () => {
    setLoading(true)
    setErrorMsg(null)
    try {
      const { data, error } = await supabase
        .from('announcements')
        .select('*')
        .order('created_at', { ascending: false })
      if (error) throw error
      setItems((data ?? []) as AnnouncementRow[])
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to load announcements.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadAnnouncements()
  }, [loadAnnouncements])

  const activeBanners = items.filter((a) => a.is_active)

  const handleToggleActive = async (item: AnnouncementRow) => {
    setTogglingId(item.id)
    const nextValue = !item.is_active
    try {
      const { error } = await supabase
        .from('announcements')
        .update({ is_active: nextValue })
        .eq('id', item.id)
      if (error) throw error
      setItems((prev) =>
        prev.map((row) => (row.id === item.id ? { ...row, is_active: nextValue } : row))
      )
      toast.success(
        nextValue ? 'Banner activated' : 'Banner paused',
        nextValue ? 'Now visible on the live top bar.' : 'Hidden from the live top bar.'
      )
    } catch (err) {
      toast.error('Toggle failed', err instanceof Error ? err.message : 'Could not update status.')
    } finally {
      setTogglingId(null)
    }
  }

  const handleDelete = async () => {
    if (!deleteTarget) return
    setDeleting(true)
    try {
      const { error } = await supabase
        .from('announcements')
        .delete()
        .eq('id', deleteTarget.id)
      if (error) throw error
      toast.success('Announcement deleted')
      setDeleteTarget(null)
      await loadAnnouncements()
    } catch (err) {
      toast.error('Delete failed', err instanceof Error ? err.message : 'Could not delete banner.')
    } finally {
      setDeleting(false)
    }
  }

  return (
    <div className="space-y-6">
      {/* Live Site Top-Bar Preview */}
      <section className="bmt-panel overflow-hidden">
        <div className="flex items-center justify-between border-b border-[var(--bmt-border)] px-5 py-3">
          <div className="flex items-center gap-2">
            <span
              className={`h-2 w-2 rounded-full ${
                activeBanners.length > 0 ? 'bg-emerald-500 dark:bg-[#D1FF00]' : 'bg-[var(--bmt-text-muted)]'
              }`}
            />
            <span className="font-mono-label text-[10px] text-[var(--bmt-text-muted)]">
              Live Top Bar Preview ({activeBanners.length} active)
            </span>
          </div>
          <span className="font-mono-label text-[10px] text-[var(--bmt-text-muted)]">
            bikemytrip.in
          </span>
        </div>
        {activeBanners.length > 0 ? (
          <div className="divide-y divide-[#0B0B0B]/15">
            {activeBanners.map((banner) => (
              <div
                key={banner.id}
                className="flex items-center justify-center gap-2 bg-[#D1FF00] px-4 py-2.5 text-center text-xs sm:text-sm font-semibold text-[#0B0B0B]"
              >
                <span>{banner.message}</span>
                {banner.link_url && (
                  <a
                    href={banner.link_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 underline underline-offset-2 shrink-0"
                  >
                    Open
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                )}
              </div>
            ))}
          </div>
        ) : (
          <div className="px-4 py-4 text-center text-xs text-[var(--bmt-text-muted)] bg-[var(--bmt-bg-subtle)]">
            No announcements are currently active on the live top bar.
          </div>
        )}
      </section>

      {/* Header Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="font-mono-label text-[10px] text-[var(--bmt-text-muted)]">
          {items.length} total banner{items.length === 1 ? '' : 's'}
        </p>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={loadAnnouncements}
            disabled={loading}
            className="bmt-btn-secondary cursor-pointer p-2"
            title="Refresh announcements"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
          <button
            type="button"
            onClick={() => {
              setEditingItem(null)
              setModalOpen(true)
            }}
            className="bmt-btn-primary inline-flex cursor-pointer items-center gap-2 px-4 py-2 font-mono-label text-xs"
          >
            <Plus className="h-4 w-4" />
            New Announcement
          </button>
        </div>
      </div>

      {errorMsg && (
        <div className="flex items-start gap-2.5 border border-red-500/40 bg-red-500/10 p-3.5 text-xs text-red-600 dark:text-red-300">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* List */}
      {loading ? (
        <div className="bmt-panel p-12 text-center font-mono-label text-xs text-[var(--bmt-text-muted)]">
          Loading announcements...
        </div>
      ) : items.length === 0 ? (
        <div className="bmt-panel p-12 text-center space-y-3">
          <Megaphone className="mx-auto h-7 w-7 text-[var(--bmt-text-muted)] opacity-50" />
          <p className="text-sm text-[var(--bmt-text-muted)]">
            No announcements created yet. Add one to display a live top bar banner on bikemytrip.in.
          </p>
        </div>
      ) : (
        <div className="bmt-panel divide-y divide-[var(--bmt-border-subtle)]">
          {items.map((item) => (
            <div
              key={item.id}
              className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 sm:px-5 hover:bg-[var(--bmt-card-hover)] transition-colors"
            >
              <div className="min-w-0 flex-1 space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`inline-flex items-center gap-1.5 border px-2 py-0.5 font-mono-label text-[10px] font-semibold ${
                      item.is_active
                        ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:border-[#D1FF00]/40 dark:bg-[#D1FF00]/10 dark:text-[#D1FF00]'
                        : 'border-[var(--bmt-border)] bg-[var(--bmt-bg-subtle)] text-[var(--bmt-text-muted)]'
                    }`}
                  >
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${
                        item.is_active ? 'bg-emerald-500 dark:bg-[#D1FF00]' : 'bg-[var(--bmt-text-muted)]'
                      }`}
                    />
                    {item.is_active ? 'Live' : 'Inactive'}
                  </span>
                  <span className="font-mono text-[10px] text-[var(--bmt-text-muted)]">
                    {formatTimestamp(item.created_at)}
                  </span>
                </div>

                <p className="text-sm font-medium text-[var(--bmt-text)] leading-relaxed">
                  {item.message}
                </p>

                {item.link_url && (
                  <a
                    href={item.link_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-mono text-[11px] text-[var(--bmt-text-muted)] hover:text-[var(--bmt-accent)] truncate max-w-full"
                  >
                    <ExternalLink className="h-3 w-3 shrink-0" />
                    <span className="truncate">{item.link_url}</span>
                  </a>
                )}
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  role="switch"
                  aria-checked={item.is_active}
                  disabled={togglingId === item.id}
                  onClick={() => handleToggleActive(item)}
                  className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer items-center border transition-colors disabled:opacity-50 ${
                    item.is_active
                      ? 'border-[var(--bmt-accent)] bg-[var(--bmt-accent)]'
                      : 'border-[var(--bmt-border)] bg-[var(--bmt-bg-subtle)]'
                  }`}
                  title={item.is_active ? 'Turn off banner' : 'Turn on banner'}
                >
                  <span
                    className={`inline-block h-5 w-5 transform transition-transform ${
                      item.is_active
                        ? 'translate-x-6 bg-[var(--bmt-accent-text)]'
                        : 'translate-x-0.5 bg-[var(--bmt-text-muted)]'
                    }`}
                  />
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setEditingItem(item)
                    setModalOpen(true)
                  }}
                  className="bmt-btn-secondary cursor-pointer p-2"
                  title="Edit announcement"
                  aria-label="Edit announcement"
                >
                  <Pencil className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteTarget(item)}
                  className="border border-[var(--bmt-border)] p-2 text-[var(--bmt-text-muted)] hover:border-red-500/40 hover:bg-red-500/10 hover:text-red-500 cursor-pointer"
                  title="Delete announcement"
                  aria-label="Delete announcement"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <AnnouncementModal
        open={modalOpen}
        editingItem={editingItem}
        onClose={() => setModalOpen(false)}
        onSaved={loadAnnouncements}
      />

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Announcement?"
        description="This banner will be permanently removed from the announcements table."
        confirmLabel="Delete"
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  )
}
