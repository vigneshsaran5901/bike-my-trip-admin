import { MessageCircle, AlertTriangle } from 'lucide-react'
import type { RideStatus, RideType } from '../types/database'

export function RideStatusBadge({ status }: { status: RideStatus | string }) {
  const upper = status.toUpperCase()
  if (upper === 'OPEN') {
    return (
      <span className="inline-flex items-center gap-1.5 border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 font-mono-label text-[10px] font-semibold text-emerald-700 dark:border-[#D1FF00]/40 dark:bg-[#D1FF00]/10 dark:text-[#D1FF00]">
        <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 dark:bg-[#D1FF00]" />
        OPEN
      </span>
    )
  }
  if (upper === 'FILLING FAST') {
    return (
      <span className="inline-flex items-center gap-1.5 border border-amber-500/40 bg-amber-500/10 px-2 py-0.5 font-mono-label text-[10px] font-semibold text-amber-700 dark:text-amber-400">
        <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
        FILLING FAST
      </span>
    )
  }
  if (upper === 'WAITLIST') {
    return (
      <span className="inline-flex items-center gap-1.5 border border-sky-500/40 bg-sky-500/10 px-2 py-0.5 font-mono-label text-[10px] font-semibold text-sky-700 dark:text-sky-400">
        <span className="h-1.5 w-1.5 rounded-full bg-sky-500" />
        WAITLIST
      </span>
    )
  }
  return (
    <span className="inline-flex items-center gap-1.5 border border-[var(--bmt-border)] bg-[var(--bmt-bg-subtle)] px-2 py-0.5 font-mono-label text-[10px] font-semibold text-[var(--bmt-text-muted)]">
      <span className="h-1.5 w-1.5 rounded-full bg-[var(--bmt-text-muted)]" />
      {upper}
    </span>
  )
}

export function RideTypeBadge({ type, price }: { type: RideType | string; price?: number }) {
  if (type === 'FREE') {
    return (
      <span className="inline-flex items-center border border-[var(--bmt-border)] px-2 py-0.5 font-mono-label text-[10px] font-semibold text-[var(--bmt-text)]">
        FREE
      </span>
    )
  }
  return (
    <span className="inline-flex items-center border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 font-mono-label text-[10px] font-semibold text-amber-700 dark:text-amber-300">
      PAID{typeof price === 'number' && price > 0 ? ` · ₹${price.toLocaleString('en-IN')}` : ''}
    </span>
  )
}

export function WhatsAppIndicator({ hasLink }: { hasLink: boolean }) {
  if (hasLink) {
    return (
      <span className="inline-flex items-center gap-1 border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 font-mono-label text-[10px] font-semibold text-emerald-700 dark:text-emerald-400">
        <MessageCircle className="h-3 w-3" />
        Linked
      </span>
    )
  }
  return (
    <span className="inline-flex items-center gap-1 border border-red-500/30 bg-red-500/10 px-2 py-0.5 font-mono-label text-[10px] font-semibold text-red-600 dark:text-red-400">
      <AlertTriangle className="h-3 w-3" />
      Missing Link
    </span>
  )
}

export function PaymentStatusBadge({ status }: { status?: string | null }) {
  const s = (status ?? 'FREE_CONFIRMED').toUpperCase()
  if (s === 'PAID_VERIFIED' || s === 'FREE_CONFIRMED') {
    return (
      <span className="inline-flex items-center border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 font-mono-label text-[10px] font-semibold text-emerald-700 dark:text-emerald-400">
        {s.replace(/_/g, ' ')}
      </span>
    )
  }
  if (s.includes('PENDING')) {
    return (
      <span className="inline-flex items-center border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 font-mono-label text-[10px] font-semibold text-amber-700 dark:text-amber-400">
        {s.replace(/_/g, ' ')}
      </span>
    )
  }
  return (
    <span className="inline-flex items-center border border-[var(--bmt-border)] bg-[var(--bmt-bg-subtle)] px-2 py-0.5 font-mono-label text-[10px] font-semibold text-[var(--bmt-text-muted)]">
      {s.replace(/_/g, ' ')}
    </span>
  )
}
