import { useEffect, useState, type FormEvent } from 'react'
import { ExternalLink, Loader2, Megaphone, X } from 'lucide-react'
import type { AnnouncementRow } from '../types/database'
import { supabase } from '../lib/supabase'
import { useToast } from '../contexts/ToastContext'

interface AnnouncementModalProps {
  open: boolean
  editingItem: AnnouncementRow | null
  onClose: () => void
  onSaved: () => void
}

export function AnnouncementModal({
  open,
  editingItem,
  onClose,
  onSaved,
}: AnnouncementModalProps) {
  const [message, setMessage] = useState('')
  const [linkUrl, setLinkUrl] = useState('')
  const [isActive, setIsActive] = useState(true)
  const [saving, setSaving] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const toast = useToast()

  useEffect(() => {
    if (!open) return
    setErrorMsg(null)
    if (editingItem) {
      setMessage(editingItem.message ?? '')
      setLinkUrl(editingItem.link_url ?? '')
      setIsActive(Boolean(editingItem.is_active))
    } else {
      setMessage('')
      setLinkUrl('')
      setIsActive(true)
    }
  }, [open, editingItem])

  if (!open) return null

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setErrorMsg(null)

    if (!message.trim()) {
      setErrorMsg('Banner message is required.')
      return
    }

    const cleanUrl = linkUrl.trim()
    if (cleanUrl) {
      try {
        new URL(cleanUrl)
      } catch {
        setErrorMsg('Optional Link URL must be a valid URL (including https://).')
        return
      }
    }

    setSaving(true)
    try {
      const payload = {
        message: message.trim(),
        link_url: cleanUrl || null,
        is_active: isActive,
      }

      if (editingItem) {
        const { error } = await supabase
          .from('announcements')
          .update(payload)
          .eq('id', editingItem.id)
        if (error) throw error
        toast.success('Announcement updated')
      } else {
        const { error } = await supabase.from('announcements').insert(payload)
        if (error) throw error
        toast.success('Announcement created', isActive ? 'Now live on top bar.' : 'Saved as draft.')
      }

      onSaved()
      onClose()
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to save announcement.'
      setErrorMsg(msg)
      toast.error('Save failed', msg)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
    >
      <div className="bmt-panel w-full max-w-lg shadow-2xl">
        <div className="flex items-center justify-between border-b border-[var(--bmt-border)] px-5 py-4">
          <div className="flex items-center gap-2.5">
            <Megaphone className="h-4 w-4 text-[var(--bmt-accent)]" />
            <h2 className="font-display text-2xl font-bold uppercase tracking-wide">
              {editingItem ? 'Edit Announcement' : 'New Announcement Banner'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 text-[var(--bmt-text-muted)] hover:text-[var(--bmt-text)]"
            aria-label="Close modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {errorMsg && (
            <div className="border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-600 dark:text-red-300">
              {errorMsg}
            </div>
          )}

          {/* Live Banner Preview */}
          <div>
            <span className="block font-mono-label text-[10px] text-[var(--bmt-text-muted)] mb-1.5">
              Live Top Bar Preview
            </span>
            <div className="flex items-center justify-center gap-2 bg-[#D1FF00] px-3 py-2 text-center text-xs font-semibold text-[#0B0B0B]">
              <span className="truncate">
                {message.trim() || 'Your live announcement banner text appears here...'}
              </span>
              {linkUrl.trim() && <ExternalLink className="h-3.5 w-3.5 shrink-0" />}
            </div>
          </div>

          <div>
            <label className="block font-mono-label text-[10px] text-[var(--bmt-text-muted)] mb-1.5">
              Banner Message *
            </label>
            <textarea
              rows={2}
              required
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Registrations for Pulicat Lake Dawn Run are now open — 12 slots left!"
              className="bmt-input w-full px-3 py-2 text-sm resize-y"
            />
          </div>

          <div>
            <label className="block font-mono-label text-[10px] text-[var(--bmt-text-muted)] mb-1.5">
              Optional Link URL
            </label>
            <input
              type="url"
              value={linkUrl}
              onChange={(e) => setLinkUrl(e.target.value)}
              placeholder="https://bikemytrip.in/#rides"
              className="bmt-input w-full px-3 py-2 text-sm font-mono"
            />
          </div>

          <label className="flex cursor-pointer items-center justify-between border border-[var(--bmt-border)] bg-[var(--bmt-bg-subtle)] px-4 py-3">
            <div>
              <p className="text-sm font-medium text-[var(--bmt-text)]">Active on Live Site</p>
              <p className="text-xs text-[var(--bmt-text-muted)]">
                Toggle on to display immediately in the bikemytrip.in top bar.
              </p>
            </div>
            <input
              type="checkbox"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
              className="h-4 w-4 accent-[#D1FF00]"
            />
          </label>

          <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-[var(--bmt-border)]">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="bmt-btn-secondary cursor-pointer px-4 py-2 font-mono-label text-xs"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="bmt-btn-primary inline-flex cursor-pointer items-center gap-2 px-5 py-2 font-mono-label text-xs"
            >
              {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              {editingItem ? 'Save Changes' : 'Create Banner'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
