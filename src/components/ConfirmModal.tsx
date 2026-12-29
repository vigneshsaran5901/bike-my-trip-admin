import { AlertTriangle, Loader2, X } from 'lucide-react'

interface ConfirmModalProps {
  open: boolean
  title: string
  description: string
  confirmLabel?: string
  loading?: boolean
  onConfirm: () => void
  onCancel: () => void
}

export function ConfirmModal({
  open,
  title,
  description,
  confirmLabel = 'Delete',
  loading = false,
  onConfirm,
  onCancel,
}: ConfirmModalProps) {
  if (!open) return null

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-modal-title"
    >
      <div className="bmt-panel w-full max-w-md shadow-2xl">
        <div className="flex items-start justify-between border-b border-[var(--bmt-border)] px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center border border-red-500/30 bg-red-500/10 text-red-500">
              <AlertTriangle className="h-4 w-4" />
            </div>
            <h2
              id="confirm-modal-title"
              className="font-display text-2xl font-bold uppercase tracking-wide text-[var(--bmt-text)]"
            >
              {title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onCancel}
            disabled={loading}
            className="p-1 text-[var(--bmt-text-muted)] hover:text-[var(--bmt-text)]"
            aria-label="Close modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="px-5 py-4">
          <p className="text-sm leading-relaxed text-[var(--bmt-text-muted)]">{description}</p>
        </div>
        <div className="flex items-center justify-end gap-2.5 border-t border-[var(--bmt-border)] px-5 py-3.5">
          <button
            type="button"
            onClick={onCancel}
            disabled={loading}
            className="bmt-btn-secondary px-4 py-2 text-xs font-mono-label cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={loading}
            className="inline-flex cursor-pointer items-center gap-2 bg-red-600 px-4 py-2 text-xs font-mono-label font-semibold text-white hover:bg-red-700 disabled:opacity-50"
          >
            {loading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  )
}
