import { useEffect, useState, type FormEvent } from 'react'
import {
  ImagePlus,
  Loader2,
  MessageCircle,
  Plus,
  Trash2,
  Upload,
  X,
  Lock,
} from 'lucide-react'
import type { FareBreakdownItem, RideStatus, RideType, RideWithLink } from '../types/database'
import { RIDEPICS_BUCKET, supabase, uploadRidePic } from '../lib/supabase'
import {
  isValidWhatsAppInviteUrl,
  isWhatsAppDomain,
  normalizeStringArray,
  slugifyRideId,
} from '../lib/utils'
import { useToast } from '../contexts/ToastContext'

interface RideModalProps {
  open: boolean
  editingRide: RideWithLink | null
  onClose: () => void
  onSaved: () => void
}

interface RideFormState {
  id: string
  code: string
  title: string
  subtitle: string
  date: string
  flag_off_time: string
  route: string
  meeting_point: string
  distance_km: string
  duration_label: string
  difficulty: string
  terrain: string
  weather_badge: string
  weather_temp: string
  ride_type: RideType
  price_inr: string
  total_slots: string
  slots_remaining: string
  status: RideStatus
  image: string
  highlightsText: string
  whatsapp_invite_url: string
}

const DEFAULT_FORM: RideFormState = {
  id: '',
  code: 'BMT-',
  title: '',
  subtitle: '',
  date: '',
  flag_off_time: '05:00 AM',
  route: '',
  meeting_point: '',
  distance_km: '120',
  duration_label: 'Half Day (5 hrs)',
  difficulty: 'Cruiser Friendly',
  terrain: 'Coastal Highway',
  weather_badge: 'Clear Dawn',
  weather_temp: '26°C',
  ride_type: 'FREE',
  price_inr: '0',
  total_slots: '30',
  slots_remaining: '30',
  status: 'OPEN',
  image: '',
  highlightsText: '',
  whatsapp_invite_url: '',
}

function parseFareBreakdown(raw: RideWithLink['fare_breakdown']): FareBreakdownItem[] {
  if (!raw) return []
  if (Array.isArray(raw)) {
    return raw
      .filter((item) => item && typeof item === 'object')
      .map((item) => ({
        label: String((item as FareBreakdownItem).label ?? ''),
        amount: Number((item as FareBreakdownItem).amount ?? 0),
      }))
  }
  return Object.entries(raw).map(([label, amount]) => ({
    label,
    amount: Number(amount ?? 0),
  }))
}

export function RideModal({ open, editingRide, onClose, onSaved }: RideModalProps) {
  const [form, setForm] = useState<RideFormState>(DEFAULT_FORM)
  const [fareItems, setFareItems] = useState<FareBreakdownItem[]>([])
  const [idManuallyEdited, setIdManuallyEdited] = useState(false)
  const [uploadingImage, setUploadingImage] = useState(false)
  const [saving, setSaving] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const toast = useToast()

  useEffect(() => {
    if (!open) return
    setErrorMsg(null)
    if (editingRide) {
      setIdManuallyEdited(true)
      setForm({
        id: editingRide.id,
        code: editingRide.code ?? '',
        title: editingRide.title ?? '',
        subtitle: editingRide.subtitle ?? '',
        date: editingRide.date ?? '',
        flag_off_time: editingRide.flag_off_time ?? '',
        route: editingRide.route ?? '',
        meeting_point: editingRide.meeting_point ?? '',
        distance_km: String(editingRide.distance_km ?? 0),
        duration_label: editingRide.duration_label ?? '',
        difficulty: editingRide.difficulty ?? '',
        terrain: editingRide.terrain ?? '',
        weather_badge: editingRide.weather_badge ?? '',
        weather_temp: editingRide.weather_temp ?? '',
        ride_type: editingRide.ride_type === 'PAID' ? 'PAID' : 'FREE',
        price_inr: String(editingRide.price_inr ?? 0),
        total_slots: String(editingRide.total_slots ?? 0),
        slots_remaining: String(editingRide.slots_remaining ?? 0),
        status: (editingRide.status as RideStatus) || 'OPEN',
        image: editingRide.image ?? '',
        highlightsText: normalizeStringArray(editingRide.highlights).join('\n'),
        whatsapp_invite_url: editingRide.whatsapp_invite_url ?? '',
      })
      setFareItems(parseFareBreakdown(editingRide.fare_breakdown))
    } else {
      setIdManuallyEdited(false)
      setForm(DEFAULT_FORM)
      setFareItems([])
    }
  }, [open, editingRide])

  if (!open) return null

  const updateField = <K extends keyof RideFormState>(key: K, value: RideFormState[K]) => {
    setForm((prev) => {
      const next = { ...prev, [key]: value }
      if (!editingRide && !idManuallyEdited && (key === 'title' || key === 'date')) {
        next.id = slugifyRideId(
          key === 'title' ? String(value) : prev.title,
          key === 'date' ? String(value) : prev.date
        )
      }
      if (key === 'ride_type' && value === 'FREE') {
        next.price_inr = '0'
      }
      return next
    })
  }

  const handleImageUpload = async (file?: File | null) => {
    if (!file) return
    setUploadingImage(true)
    setErrorMsg(null)
    try {
      const publicUrl = await uploadRidePic(file, 'rides')
      setForm((prev) => ({ ...prev, image: publicUrl }))
      toast.success('Poster uploaded', `Saved to ${RIDEPICS_BUCKET} bucket.`)
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to upload image.'
      setErrorMsg(message)
      toast.error('Upload failed', message)
    } finally {
      setUploadingImage(false)
    }
  }

  const addFareItem = () => {
    setFareItems((prev) => [...prev, { label: '', amount: 0 }])
  }

  const updateFareItem = (index: number, patch: Partial<FareBreakdownItem>) => {
    setFareItems((prev) => prev.map((item, i) => (i === index ? { ...item, ...patch } : item)))
  }

  const removeFareItem = (index: number) => {
    setFareItems((prev) => prev.filter((_, i) => i !== index))
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setErrorMsg(null)

    const trimmedId = form.id.trim()
    if (!trimmedId) {
      setErrorMsg('Ride ID (slug) is required.')
      return
    }
    if (!form.title.trim() || !form.code.trim()) {
      setErrorMsg('Ride code and title are required.')
      return
    }
    if (!form.image.trim()) {
      setErrorMsg('Please upload a ride poster image or paste an image URL.')
      return
    }
    const waUrl = form.whatsapp_invite_url.trim()
    if (waUrl && !isValidWhatsAppInviteUrl(waUrl)) {
      setErrorMsg('WhatsApp Group Invite Link must be a valid http(s) URL.')
      return
    }

    const totalSlots = Math.max(0, Number.parseInt(form.total_slots, 10) || 0)
    const slotsRemaining = Math.max(0, Number.parseInt(form.slots_remaining, 10) || 0)
    const distanceKm = Math.max(0, Number(form.distance_km) || 0)
    const priceInr = form.ride_type === 'PAID' ? Math.max(0, Number(form.price_inr) || 0) : 0

    const highlights = form.highlightsText
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)

    const cleanedFare = fareItems
      .map((item) => ({ label: item.label.trim(), amount: Number(item.amount) || 0 }))
      .filter((item) => item.label.length > 0)

    const payload = {
      id: trimmedId,
      code: form.code.trim().toUpperCase(),
      title: form.title.trim(),
      subtitle: form.subtitle.trim(),
      date: form.date.trim(),
      flag_off_time: form.flag_off_time.trim(),
      route: form.route.trim(),
      meeting_point: form.meeting_point.trim(),
      distance_km: distanceKm,
      duration_label: form.duration_label.trim(),
      difficulty: form.difficulty.trim(),
      terrain: form.terrain.trim(),
      weather_badge: form.weather_badge.trim() || null,
      weather_temp: form.weather_temp.trim() || null,
      ride_type: form.ride_type,
      price_inr: priceInr,
      fare_breakdown: form.ride_type === 'PAID' && cleanedFare.length > 0 ? cleanedFare : null,
      total_slots: totalSlots,
      slots_remaining: slotsRemaining,
      status: form.status,
      image: form.image.trim(),
      highlights,
    }

    setSaving(true)
    try {
      if (editingRide) {
        const { error: rideError } = await supabase
          .from('rides')
          .update(payload)
          .eq('id', editingRide.id)
        if (rideError) throw rideError
      } else {
        const { error: rideError } = await supabase.from('rides').insert(payload)
        if (rideError) throw rideError
      }

      // Upsert or remove the private WhatsApp link in `ride_private_links`
      if (waUrl) {
        const { error: linkError } = await supabase
          .from('ride_private_links')
          .upsert(
            {
              ride_id: trimmedId,
              whatsapp_invite_url: waUrl,
              updated_at: new Date().toISOString(),
            },
            { onConflict: 'ride_id' }
          )
        if (linkError) {
          throw new Error(
            `Ride saved, but WhatsApp link upsert failed: ${linkError.message}`
          )
        }
      } else if (editingRide?.whatsapp_invite_url) {
        const { error: delLinkError } = await supabase
          .from('ride_private_links')
          .delete()
          .eq('ride_id', trimmedId)
        if (delLinkError) {
          throw new Error(
            `Ride saved, but clearing old WhatsApp link failed: ${delLinkError.message}`
          )
        }
      }

      toast.success(
        editingRide ? 'Ride updated' : 'Ride created',
        waUrl
          ? `${payload.code} and WhatsApp invite link saved.`
          : `${payload.code} saved (no WhatsApp link set yet).`
      )
      onSaved()
      onClose()
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to save ride.'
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
      <div className="bmt-panel my-auto w-full max-w-4xl shadow-2xl">
        {/* Header */}
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-[var(--bmt-border)] bg-[var(--bmt-card)] px-5 py-4 sm:px-6">
          <div>
            <p className="font-mono-label text-[10px] text-[var(--bmt-text-muted)]">
              {editingRide ? `Editing ${editingRide.code}` : 'New Ride Dispatch'}
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-black uppercase tracking-wide leading-tight">
              {editingRide ? 'Edit Ride & WhatsApp Link' : 'Add New Ride'}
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

        <form onSubmit={handleSubmit} className="divide-y divide-[var(--bmt-border)]">
          {errorMsg && (
            <div className="bg-red-500/10 border-b border-red-500/30 px-5 py-3 text-xs text-red-600 dark:text-red-300">
              {errorMsg}
            </div>
          )}

          {/* Dedicated Private WhatsApp Invite Link Section */}
          <div className="bg-emerald-500/[0.06] dark:bg-[#D1FF00]/[0.04] px-5 py-5 sm:px-6">
            <div className="flex items-center justify-between gap-2 mb-2.5">
              <div className="flex items-center gap-2">
                <MessageCircle className="h-4 w-4 text-emerald-600 dark:text-[#D1FF00]" />
                <h3 className="font-mono-label text-xs font-bold text-[var(--bmt-text)]">
                  WhatsApp Group Invite Link (Private Table)
                </h3>
              </div>
              <span className="inline-flex items-center gap-1 font-mono-label text-[10px] text-[var(--bmt-text-muted)]">
                <Lock className="h-3 w-3" />
                ride_private_links
              </span>
            </div>
            <input
              type="url"
              value={form.whatsapp_invite_url}
              onChange={(e) => updateField('whatsapp_invite_url', e.target.value)}
              placeholder="https://chat.whatsapp.com/..."
              className="bmt-input w-full px-3 py-2.5 text-sm font-mono"
            />
            <p className="mt-1.5 text-xs text-[var(--bmt-text-muted)]">
              Upserted securely into <code className="font-mono">ride_private_links</code> (never stored on the public <code className="font-mono">rides</code> row).
              {form.whatsapp_invite_url.trim() && !isWhatsAppDomain(form.whatsapp_invite_url) && (
                <span className="ml-1 text-amber-600 dark:text-amber-400">
                  Note: URL does not appear to be a standard WhatsApp invite domain.
                </span>
              )}
            </p>
          </div>

          {/* Core Identity */}
          <div className="px-5 py-5 sm:px-6 space-y-4">
            <h3 className="font-mono-label text-[11px] font-semibold text-[var(--bmt-text-muted)]">
              01 · Core Details
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block font-mono-label text-[10px] text-[var(--bmt-text-muted)] mb-1.5">
                  Ride Code *
                </label>
                <input
                  type="text"
                  required
                  value={form.code}
                  onChange={(e) => updateField('code', e.target.value)}
                  placeholder="BMT-071"
                  className="bmt-input w-full px-3 py-2 text-sm font-mono uppercase"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block font-mono-label text-[10px] text-[var(--bmt-text-muted)] mb-1.5">
                  Ride ID (Primary Key Slug) *
                </label>
                <input
                  type="text"
                  required
                  disabled={Boolean(editingRide)}
                  value={form.id}
                  onChange={(e) => {
                    setIdManuallyEdited(true)
                    updateField('id', e.target.value)
                  }}
                  placeholder="pulicat-lake-ride-2027-01-03"
                  className="bmt-input w-full px-3 py-2 text-sm font-mono disabled:opacity-60"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block font-mono-label text-[10px] text-[var(--bmt-text-muted)] mb-1.5">
                  Title *
                </label>
                <input
                  type="text"
                  required
                  value={form.title}
                  onChange={(e) => updateField('title', e.target.value)}
                  placeholder="Pulicat Lake Dawn Run"
                  className="bmt-input w-full px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block font-mono-label text-[10px] text-[var(--bmt-text-muted)] mb-1.5">
                  Subtitle *
                </label>
                <input
                  type="text"
                  required
                  value={form.subtitle}
                  onChange={(e) => updateField('subtitle', e.target.value)}
                  placeholder="Salt flats, backwaters & sunrise breakfast"
                  className="bmt-input w-full px-3 py-2 text-sm"
                />
              </div>
            </div>
          </div>

          {/* Schedule & Route */}
          <div className="px-5 py-5 sm:px-6 space-y-4">
            <h3 className="font-mono-label text-[11px] font-semibold text-[var(--bmt-text-muted)]">
              02 · Schedule & Route
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block font-mono-label text-[10px] text-[var(--bmt-text-muted)] mb-1.5">
                  Date Label *
                </label>
                <input
                  type="text"
                  required
                  value={form.date}
                  onChange={(e) => updateField('date', e.target.value)}
                  placeholder="SUNDAY, 3 JAN 2027"
                  className="bmt-input w-full px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block font-mono-label text-[10px] text-[var(--bmt-text-muted)] mb-1.5">
                  Flag-Off Time *
                </label>
                <input
                  type="text"
                  required
                  value={form.flag_off_time}
                  onChange={(e) => updateField('flag_off_time', e.target.value)}
                  placeholder="05:00 AM"
                  className="bmt-input w-full px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block font-mono-label text-[10px] text-[var(--bmt-text-muted)] mb-1.5">
                  Route *
                </label>
                <input
                  type="text"
                  required
                  value={form.route}
                  onChange={(e) => updateField('route', e.target.value)}
                  placeholder="Chennai → Ponneri → Pulicat Lake → Chennai"
                  className="bmt-input w-full px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block font-mono-label text-[10px] text-[var(--bmt-text-muted)] mb-1.5">
                  Meeting Point *
                </label>
                <input
                  type="text"
                  required
                  value={form.meeting_point}
                  onChange={(e) => updateField('meeting_point', e.target.value)}
                  placeholder="Madhavaram Roundtana Shell Bunk"
                  className="bmt-input w-full px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div>
                <label className="block font-mono-label text-[10px] text-[var(--bmt-text-muted)] mb-1.5">
                  Distance (km) *
                </label>
                <input
                  type="number"
                  required
                  min={1}
                  value={form.distance_km}
                  onChange={(e) => updateField('distance_km', e.target.value)}
                  className="bmt-input w-full px-3 py-2 text-sm font-mono"
                />
              </div>
              <div>
                <label className="block font-mono-label text-[10px] text-[var(--bmt-text-muted)] mb-1.5">
                  Duration Label *
                </label>
                <input
                  type="text"
                  required
                  value={form.duration_label}
                  onChange={(e) => updateField('duration_label', e.target.value)}
                  placeholder="Half Day (5 hrs)"
                  className="bmt-input w-full px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block font-mono-label text-[10px] text-[var(--bmt-text-muted)] mb-1.5">
                  Difficulty *
                </label>
                <input
                  type="text"
                  required
                  value={form.difficulty}
                  onChange={(e) => updateField('difficulty', e.target.value)}
                  list="bmt-difficulty-options"
                  placeholder="Cruiser Friendly"
                  className="bmt-input w-full px-3 py-2 text-sm"
                />
                <datalist id="bmt-difficulty-options">
                  <option value="Cruiser Friendly" />
                  <option value="Moderate Twisties" />
                  <option value="Endurance Touring" />
                </datalist>
              </div>
              <div>
                <label className="block font-mono-label text-[10px] text-[var(--bmt-text-muted)] mb-1.5">
                  Terrain *
                </label>
                <input
                  type="text"
                  required
                  value={form.terrain}
                  onChange={(e) => updateField('terrain', e.target.value)}
                  placeholder="Coastal Highway"
                  className="bmt-input w-full px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block font-mono-label text-[10px] text-[var(--bmt-text-muted)] mb-1.5">
                  Weather Badge
                </label>
                <input
                  type="text"
                  value={form.weather_badge}
                  onChange={(e) => updateField('weather_badge', e.target.value)}
                  placeholder="Cool Coastal Breeze"
                  className="bmt-input w-full px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block font-mono-label text-[10px] text-[var(--bmt-text-muted)] mb-1.5">
                  Weather Temp
                </label>
                <input
                  type="text"
                  value={form.weather_temp}
                  onChange={(e) => updateField('weather_temp', e.target.value)}
                  placeholder="24°C"
                  className="bmt-input w-full px-3 py-2 text-sm"
                />
              </div>
            </div>
          </div>

          {/* Pricing, Capacity & Status */}
          <div className="px-5 py-5 sm:px-6 space-y-4">
            <h3 className="font-mono-label text-[11px] font-semibold text-[var(--bmt-text-muted)]">
              03 · Pricing, Slots & Status
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-4">
              <div>
                <label className="block font-mono-label text-[10px] text-[var(--bmt-text-muted)] mb-1.5">
                  Ride Type
                </label>
                <select
                  value={form.ride_type}
                  onChange={(e) => updateField('ride_type', e.target.value as RideType)}
                  className="bmt-input w-full px-3 py-2 text-sm"
                >
                  <option value="FREE">FREE</option>
                  <option value="PAID">PAID</option>
                </select>
              </div>
              <div>
                <label className="block font-mono-label text-[10px] text-[var(--bmt-text-muted)] mb-1.5">
                  Price (INR)
                </label>
                <input
                  type="number"
                  min={0}
                  disabled={form.ride_type === 'FREE'}
                  value={form.price_inr}
                  onChange={(e) => updateField('price_inr', e.target.value)}
                  className="bmt-input w-full px-3 py-2 text-sm font-mono disabled:opacity-50"
                />
              </div>
              <div>
                <label className="block font-mono-label text-[10px] text-[var(--bmt-text-muted)] mb-1.5">
                  Total Slots *
                </label>
                <input
                  type="number"
                  min={0}
                  required
                  value={form.total_slots}
                  onChange={(e) => updateField('total_slots', e.target.value)}
                  className="bmt-input w-full px-3 py-2 text-sm font-mono"
                />
              </div>
              <div>
                <label className="block font-mono-label text-[10px] text-[var(--bmt-text-muted)] mb-1.5">
                  Slots Left *
                </label>
                <input
                  type="number"
                  min={0}
                  required
                  value={form.slots_remaining}
                  onChange={(e) => updateField('slots_remaining', e.target.value)}
                  className="bmt-input w-full px-3 py-2 text-sm font-mono"
                />
              </div>
              <div className="col-span-2 sm:col-span-1">
                <label className="block font-mono-label text-[10px] text-[var(--bmt-text-muted)] mb-1.5">
                  Status
                </label>
                <select
                  value={form.status}
                  onChange={(e) => updateField('status', e.target.value as RideStatus)}
                  className="bmt-input w-full px-3 py-2 text-sm"
                >
                  <option value="OPEN">OPEN</option>
                  <option value="CLOSED">CLOSED</option>
                  <option value="FILLING FAST">FILLING FAST</option>
                  <option value="WAITLIST">WAITLIST</option>
                </select>
              </div>
            </div>

            {form.ride_type === 'PAID' && (
              <div className="border border-[var(--bmt-border)] bg-[var(--bmt-bg-subtle)] p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-mono-label text-[10px] text-[var(--bmt-text-muted)]">
                    Fare Breakdown (Optional)
                  </span>
                  <button
                    type="button"
                    onClick={addFareItem}
                    className="bmt-btn-secondary inline-flex cursor-pointer items-center gap-1 px-2.5 py-1 font-mono-label text-[10px]"
                  >
                    <Plus className="h-3 w-3" /> Add Item
                  </button>
                </div>
                {fareItems.length === 0 ? (
                  <p className="text-xs text-[var(--bmt-text-muted)]">
                    No breakdown items added. Leave empty to store <code className="font-mono">null</code>.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {fareItems.map((item, idx) => (
                      <div key={idx} className="flex items-center gap-2">
                        <input
                          type="text"
                          value={item.label}
                          onChange={(e) => updateFareItem(idx, { label: e.target.value })}
                          placeholder="Breakfast & Chai"
                          className="bmt-input flex-1 px-3 py-1.5 text-xs"
                        />
                        <input
                          type="number"
                          min={0}
                          value={item.amount}
                          onChange={(e) =>
                            updateFareItem(idx, { amount: Number(e.target.value) || 0 })
                          }
                          placeholder="250"
                          className="bmt-input w-28 px-3 py-1.5 text-xs font-mono"
                        />
                        <button
                          type="button"
                          onClick={() => removeFareItem(idx)}
                          className="p-1.5 text-[var(--bmt-text-muted)] hover:text-red-500"
                          aria-label="Remove fare item"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Poster Image & Highlights */}
          <div className="px-5 py-5 sm:px-6 space-y-4">
            <h3 className="font-mono-label text-[11px] font-semibold text-[var(--bmt-text-muted)]">
              04 · Poster Image ({RIDEPICS_BUCKET}) & Highlights
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-start">
              <div className="md:col-span-2 space-y-2.5">
                <label className="block font-mono-label text-[10px] text-[var(--bmt-text-muted)]">
                  Poster Image URL *
                </label>
                <input
                  type="url"
                  required
                  value={form.image}
                  onChange={(e) => updateField('image', e.target.value)}
                  placeholder="https://.../storage/v1/object/public/Ridepics/rides/..."
                  className="bmt-input w-full px-3 py-2 text-xs font-mono"
                />
                <label className="bmt-btn-secondary inline-flex cursor-pointer items-center gap-2 px-3.5 py-2 font-mono-label text-[11px]">
                  {uploadingImage ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Upload className="h-3.5 w-3.5" />
                  )}
                  {uploadingImage ? 'Uploading to Ridepics...' : 'Upload Poster to Ridepics'}
                  <input
                    type="file"
                    accept="image/*"
                    disabled={uploadingImage}
                    className="hidden"
                    onChange={(e) => {
                      handleImageUpload(e.target.files?.[0])
                      e.currentTarget.value = ''
                    }}
                  />
                </label>
              </div>

              <div className="aspect-[16/10] w-full overflow-hidden border border-[var(--bmt-border)] bg-[var(--bmt-bg-subtle)] flex items-center justify-center">
                {form.image ? (
                  <img
                    src={form.image}
                    alt="Ride poster preview"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex flex-col items-center gap-1.5 text-[var(--bmt-text-muted)]">
                    <ImagePlus className="h-6 w-6 opacity-50" />
                    <span className="font-mono-label text-[9px]">Poster Preview</span>
                  </div>
                )}
              </div>
            </div>

            <div>
              <label className="block font-mono-label text-[10px] text-[var(--bmt-text-muted)] mb-1.5">
                Highlights (one bullet per line)
              </label>
              <textarea
                rows={4}
                value={form.highlightsText}
                onChange={(e) => updateField('highlightsText', e.target.value)}
                placeholder={'Staggered formation led by senior marshals\nSunrise photo stop at Pulicat backwaters\nGroup breakfast included at local mess'}
                className="bmt-input w-full px-3 py-2 text-sm resize-y"
              />
            </div>
          </div>

          {/* Actions */}
          <div className="sticky bottom-0 flex items-center justify-end gap-3 bg-[var(--bmt-card)] px-5 py-4 sm:px-6">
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
              disabled={saving || uploadingImage}
              className="bmt-btn-primary inline-flex cursor-pointer items-center gap-2 px-5 py-2 font-mono-label text-xs"
            >
              {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              {editingRide ? 'Save Changes' : 'Create Ride'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
