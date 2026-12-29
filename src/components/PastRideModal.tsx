import { useEffect, useState, type FormEvent } from 'react'
import { Loader2, Plus, Trash2, Upload, X } from 'lucide-react'
import type { PastRideRow } from '../types/database'
import { RIDEPICS_BUCKET, supabase, uploadRidePic } from '../lib/supabase'
import { normalizeStringArray } from '../lib/utils'
import { useToast } from '../contexts/ToastContext'

interface PastRideModalProps {
  open: boolean
  editingEntry: PastRideRow | null
  onClose: () => void
  onSaved: () => void
}

export function PastRideModal({ open, editingEntry, onClose, onSaved }: PastRideModalProps) {
  const [title, setTitle] = useState('')
  const [date, setDate] = useState('')
  const [location, setLocation] = useState('')
  const [details, setDetails] = useState('')
  const [images, setImages] = useState<string[]>([])
  const [manualUrl, setManualUrl] = useState('')
  const [uploading, setUploading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const toast = useToast()

  useEffect(() => {
    if (!open) return
    setErrorMsg(null)
    setManualUrl('')
    if (editingEntry) {
      setTitle(editingEntry.title ?? '')
      setDate(editingEntry.date ?? '')
      setLocation(editingEntry.location ?? '')
      setDetails(editingEntry.details ?? '')
      setImages(normalizeStringArray(editingEntry.images))
    } else {
      setTitle('')
      setDate('')
      setLocation('')
      setDetails('')
      setImages([])
    }
  }, [open, editingEntry])

  if (!open) return null

  const handleFilesSelected = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return
    setUploading(true)
    setErrorMsg(null)
    try {
      const files = Array.from(fileList)
      const uploadedUrls: string[] = []
      for (const file of files) {
        const url = await uploadRidePic(file, 'past-rides')
        uploadedUrls.push(url)
      }
      setImages((prev) => [...prev, ...uploadedUrls])
      toast.success(
        uploadedUrls.length === 1 ? 'Photo uploaded' : `${uploadedUrls.length} photos uploaded`,
        `Saved to ${RIDEPICS_BUCKET}/past-rides.`
      )
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to upload photos.'
      setErrorMsg(message)
      toast.error('Upload failed', message)
    } finally {
      setUploading(false)
    }
  }

  const handleAddManualUrl = () => {
    const trimmed = manualUrl.trim()
    if (!trimmed) return
    try {
      new URL(trimmed)
      setImages((prev) => [...prev, trimmed])
      setManualUrl('')
    } catch {
      setErrorMsg('Please enter a valid image URL.')
    }
  }

  const removeImage = (index: number) => {
    setImages((prev) => prev.filter((_, idx) => idx !== index))
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setErrorMsg(null)

    if (!title.trim() || !date.trim() || !location.trim()) {
      setErrorMsg('Title, date, and location are required.')
      return
    }

    setSaving(true)
    try {
      const payload = {
        title: title.trim(),
        date: date.trim(),
        location: location.trim(),
        details: details.trim(),
        images,
      }

      if (editingEntry) {
        const { error } = await supabase
          .from('past_rides')
          .update(payload)
          .eq('id', editingEntry.id)
        if (error) throw error
        toast.success('Past ride updated', `"${payload.title}" saved.`)
      } else {
        const { error } = await supabase.from('past_rides').insert(payload)
        if (error) throw error
        toast.success('Past ride added', `"${payload.title}" published to gallery.`)
      }

      onSaved()
      onClose()
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to save past ride.'
      setErrorMsg(message)
      toast.error('Save failed', message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/75 p-3 sm:p-6 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
    >
      <div className="bmt-panel my-auto w-full max-w-2xl shadow-2xl">
        <div className="flex items-center justify-between border-b border-[var(--bmt-border)] px-5 py-4">
          <div>
            <p className="font-mono-label text-[10px] text-[var(--bmt-text-muted)]">
              past_rides · {RIDEPICS_BUCKET}
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-black uppercase tracking-wide">
              {editingEntry ? 'Edit Past Ride Showcase' : 'Add Past Ride Showcase'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="border border-[var(--bmt-border)] p-1.5 text-[var(--bmt-text-muted)] hover:text-[var(--bmt-text)]"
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

          <div>
            <label className="block font-mono-label text-[10px] text-[var(--bmt-text-muted)] mb-1.5">
              Title *
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Yelagiri 14-Hairpin Breakfast Run"
              className="bmt-input w-full px-3 py-2 text-sm"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block font-mono-label text-[10px] text-[var(--bmt-text-muted)] mb-1.5">
                Date *
              </label>
              <input
                type="text"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                placeholder="15 NOV 2026"
                className="bmt-input w-full px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block font-mono-label text-[10px] text-[var(--bmt-text-muted)] mb-1.5">
                Location *
              </label>
              <input
                type="text"
                required
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="Yelagiri Hills, TN"
                className="bmt-input w-full px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block font-mono-label text-[10px] text-[var(--bmt-text-muted)] mb-1.5">
              Short Recap / Details
            </label>
            <textarea
              rows={3}
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              placeholder="28 bikes rolled out from Poonamallee at 4:45 AM. Crisp morning mist across the 14 hairpins, zero incidents, hot filter coffee at the summit."
              className="bmt-input w-full px-3 py-2 text-sm resize-y"
            />
          </div>

          {/* Multi-photo uploader */}
          <div className="space-y-3 border border-[var(--bmt-border)] bg-[var(--bmt-bg-subtle)] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-mono-label text-[10px] text-[var(--bmt-text-muted)]">
                Gallery Photos ({images.length})
              </span>
              <label className="bmt-btn-primary inline-flex cursor-pointer items-center gap-2 px-3 py-1.5 font-mono-label text-[10px]">
                {uploading ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Upload className="h-3.5 w-3.5" />
                )}
                {uploading ? 'Uploading...' : 'Upload Multiple Photos'}
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  disabled={uploading}
                  className="hidden"
                  onChange={(e) => {
                    handleFilesSelected(e.target.files)
                    e.currentTarget.value = ''
                  }}
                />
              </label>
            </div>

            <div className="flex gap-2">
              <input
                type="url"
                value={manualUrl}
                onChange={(e) => setManualUrl(e.target.value)}
                placeholder="Or paste an existing image URL..."
                className="bmt-input flex-1 px-3 py-1.5 text-xs font-mono"
              />
              <button
                type="button"
                onClick={handleAddManualUrl}
                className="bmt-btn-secondary inline-flex cursor-pointer items-center gap-1 px-3 py-1.5 font-mono-label text-[10px]"
              >
                <Plus className="h-3.5 w-3.5" /> Add
              </button>
            </div>

            {images.length > 0 ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 pt-1">
                {images.map((url, idx) => (
                  <div
                    key={`${url}-${idx}`}
                    className="group relative aspect-[4/3] overflow-hidden border border-[var(--bmt-border)] bg-black/20"
                  >
                    <img
                      src={url}
                      alt={`Past ride photo ${idx + 1}`}
                      className="h-full w-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => removeImage(idx)}
                      className="absolute right-1.5 top-1.5 flex h-7 w-7 cursor-pointer items-center justify-center bg-black/75 text-white opacity-90 hover:bg-red-600 transition-colors"
                      aria-label="Remove photo"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                    {idx === 0 && (
                      <span className="absolute left-1.5 bottom-1.5 bg-[#D1FF00] px-1.5 py-0.5 font-mono-label text-[9px] font-bold text-[#0B0B0B]">
                        Cover
                      </span>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <p className="py-4 text-center text-xs text-[var(--bmt-text-muted)]">
                No photos uploaded yet. Select one or multiple images above.
              </p>
            )}
          </div>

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
              disabled={saving || uploading}
              className="bmt-btn-primary inline-flex cursor-pointer items-center gap-2 px-5 py-2 font-mono-label text-xs"
            >
              {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              {editingEntry ? 'Save Changes' : 'Publish Showcase'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
