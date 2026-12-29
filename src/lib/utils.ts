import type { RideRegistrationRow, RideWaitlistRow } from '../types/database'

export function slugifyRideId(title: string, date?: string): string {
  const cleanTitle = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48)

  if (!date) return cleanTitle || `ride-${Date.now()}`

  const parsed = new Date(date.replace(/^[a-z]+,\s*/i, ''))
  if (!Number.isNaN(parsed.getTime())) {
    const yyyy = parsed.getFullYear()
    const mm = String(parsed.getMonth() + 1).padStart(2, '0')
    const dd = String(parsed.getDate()).padStart(2, '0')
    return `${cleanTitle}-${yyyy}-${mm}-${dd}`
  }

  const cleanDate = date
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 20)
  return cleanDate ? `${cleanTitle}-${cleanDate}` : cleanTitle
}

export function isValidWhatsAppInviteUrl(url: string): boolean {
  const trimmed = url.trim()
  if (!trimmed) return true
  try {
    const parsed = new URL(trimmed)
    return parsed.protocol === 'https:' || parsed.protocol === 'http:'
  } catch {
    return false
  }
}

export function isWhatsAppDomain(url: string): boolean {
  try {
    const host = new URL(url.trim()).hostname.toLowerCase()
    return host === 'chat.whatsapp.com' || host.endsWith('.whatsapp.com') || host === 'wa.me'
  } catch {
    return false
  }
}

export function formatCurrencyInr(amount: number | null | undefined): string {
  const safe = Number.isFinite(Number(amount)) ? Number(amount) : 0
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(safe)
}

export function formatTimestamp(value?: string | null): string {
  if (!value) return '—'
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return value
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(d)
}

export function formatShortDate(value?: string | null): string {
  if (!value) return '—'
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return value
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(d)
}

export function getRiderName(row: RideRegistrationRow | RideWaitlistRow): string {
  return (row.full_name ?? row.name ?? 'Unnamed Rider').trim() || 'Unnamed Rider'
}

export function getRiderPhone(row: RideRegistrationRow | RideWaitlistRow): string {
  return (row.phone ?? '—').trim() || '—'
}

export function getRiderBikeSummary(row: RideRegistrationRow | RideWaitlistRow): string {
  const parts: string[] = []
  if (row.bike_model) parts.push(row.bike_model)
  if (row.engine_cc) parts.push(`${row.engine_cc}cc`)
  if ('bike_style' in row && row.bike_style) parts.push(row.bike_style)
  if (parts.length > 0) return parts.join(' · ')
  if ('details' in row && row.details) return row.details
  return '—'
}

function escapeCsvCell(value: unknown): string {
  const str = value === null || value === undefined ? '' : String(value)
  const escaped = str.replace(/"/g, '""')
  if (/[",\n\r]/.test(escaped)) {
    return `"${escaped}"`
  }
  return escaped
}

export function exportToCsv(
  filename: string,
  headers: string[],
  rows: Array<Array<unknown>>
): void {
  const csvLines = [
    headers.map(escapeCsvCell).join(','),
    ...rows.map((row) => row.map(escapeCsvCell).join(',')),
  ]
  const blob = new Blob([csvLines.join('\r\n')], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename.endsWith('.csv') ? filename : `${filename}.csv`
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}

export function normalizeStringArray(value: unknown): string[] {
  if (Array.isArray(value)) {
    return value.map((item) => String(item).trim()).filter(Boolean)
  }
  if (typeof value === 'string' && value.trim()) {
    try {
      const parsed = JSON.parse(value)
      if (Array.isArray(parsed)) {
        return parsed.map((item) => String(item).trim()).filter(Boolean)
      }
    } catch {
      return value
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean)
    }
  }
  return []
}
