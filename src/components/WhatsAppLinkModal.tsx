import { useEffect, useState, type FormEvent } from 'react'
import { ExternalLink, Loader2, MessageCircle, Trash2, X } from 'lucide-react'
import type { RideWithLink } from '../types/database'
import { supabase } from '../lib/supabase'
import {
  formatTimestamp,
  isValidWhatsAppInviteUrl,
  isWhatsAppDomain,
} from '../lib/utils'
import { useToast } from '../contexts/ToastContext'

interface WhatsAppLinkModalProps {
  ride: RideWithLink | null
  onClose: () => void
  onSaved: () => void
}

export function WhatsAppLinkModal({ ride, onClose, onSaved }: WhatsAppLinkModalProps) {
  const [url, setUrl] = useState('')
  const [saving, setSaving] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const toast = useToast()

  useEffect(() => {
    if (ride) {
      setUrl(ride.whatsapp_invite_url ?? '')
      setErrorMsg(null)
    }
  }, [ride])

  if (!ride) return null

  const handleSave = async (e: FormEvent) => {
    e.preventDefault()
    setErrorMsg(null)
    const trimmed = url.trim()

    if (!trimmed) {
      setErrorMsg('Enter a WhatsApp invite URL, or click "Remove Link" to clear it.')
      return
    }
    if (!isValidWhatsAppInviteUrl(trimmed)) {
      setErrorMsg('Please enter a valid http(s) URL.')
      return
    }

    setSaving(true)
    try {
      const { error } = await supabase.from('ride_private_links').upsert(
        {
          ride_id: ride.id,
          whatsapp_invite_url: trimmed,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'ride_id' }
      )
      if (error) throw error
      toast.success('WhatsApp link updated', `${ride.code} private invite rotated.`)
      onSaved()
      onClose()
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to update WhatsApp link.'
      setErrorMsg(message)
      toast.error('Update failed', message)
    } finally {
      setSaving(false)
    }
  }

  const handleRemove = async () => {
    setSaving(true)
    setErrorMsg(null)
    try {
      const { error } = await supabase
        .from('ride_private_links')
        .delete()
        .eq('ride_id', ride.id)
      if (error) throw error
      toast.info('WhatsApp link removed', `${ride.code} no longer has a group link configured.`)
      onSaved()
      onClose()
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to remove WhatsApp link.'
      setErrorMsg(message)
      toast.error('Remove failed', message)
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
        <div className="flex items-start justify-between border-b border-[var(--bmt-border)] px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center border border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:border-[#D1FF00]/40 dark:bg-[#D1FF00]/10 dark:text-[#D1FF00]">
              <MessageCircle className="h-4 w-4" />
            </div>
            <div>
              <p className="font-mono-label text-[10px] text-[var(--bmt-text-muted)]">
                {ride.code} · ride_private_links
              </p>
              <h2 className="font-display text-2xl font-bold uppercase tracking-wide">
                Update WhatsApp Link
              </h2>
            </div>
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

        <form onSubmit={handleSave} className="p-5 space-y-4">
          <div>
            <p className="text-sm font-medium text-[var(--bmt-text)]">{ride.title}</p>
            {ride.whatsapp_updated_at && (
              <p className="mt-0.5 font-mono-label text-[10px] text-[var(--bmt-text-muted)]">
                Last updated: {formatTimestamp(ride.whatsapp_updated_at)}
              </p>
            )}
          </div>

          {errorMsg && (
            <div className="border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-600 dark:text-red-300">
              {errorMsg}
            </div>
          )}

          <div>
            <label className="block font-mono-label text-[10px] text-[var(--bmt-text-muted)] mb-1.5">
              WhatsApp Group Invite URL
            </label>
            <div className="flex gap-2">
              <input
                type="url"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://chat.whatsapp.com/..."
                autoFocus
                className="bmt-input flex-1 px-3 py-2.5 text-sm font-mono"
              />
              {url.trim() && isValidWhatsAppInviteUrl(url) && (
                <a
                  href={url.trim()}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="bmt-btn-secondary flex items-center justify-center px-3"
                  title="Test link in new tab"
                >
                  <ExternalLink className="h-4 w-4" />
                </a>
              )}
            </div>
            {url.trim() && !isWhatsAppDomain(url) && isValidWhatsAppInviteUrl(url) && (
              <p className="mt-1.5 text-xs text-amber-600 dark:text-amber-400">
                Heads up: this isn&apos;t a standard chat.whatsapp.com link.
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[var(--bmt-border)]">
            {ride.whatsapp_invite_url ? (
              <button
                type="button"
                onClick={handleRemove}
                disabled={saving}
                className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-mono-label text-red-600 hover:underline dark:text-red-400 disabled:opacity-50"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Remove Link
              </button>
            ) : (
              <span />
            )}

            <div className="flex items-center gap-2">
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
                className="bmt-btn-primary inline-flex cursor-pointer items-center gap-2 px-4 py-2 font-mono-label text-xs"
              >
                {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                Save Link
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  )
}
