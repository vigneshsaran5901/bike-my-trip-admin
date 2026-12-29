import {
  createContext,
  useCallback,
  useContext,
  useState,
  type ReactNode,
} from 'react'
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react'

type ToastVariant = 'success' | 'error' | 'info'

interface ToastItem {
  id: string
  title: string
  description?: string
  variant: ToastVariant
}

interface ToastContextValue {
  toast: (options: Omit<ToastItem, 'id'>) => void
  success: (title: string, description?: string) => void
  error: (title: string, description?: string) => void
  info: (title: string, description?: string) => void
}

const ToastContext = createContext<ToastContextValue | null>(null)

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([])

  const dismiss = useCallback((id: string) => {
    setItems((prev) => prev.filter((item) => item.id !== id))
  }, [])

  const toast = useCallback(
    (options: Omit<ToastItem, 'id'>) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
      setItems((prev) => [...prev.slice(-4), { ...options, id }])
      window.setTimeout(() => {
        dismiss(id)
      }, options.variant === 'error' ? 6000 : 3800)
    },
    [dismiss]
  )

  const success = useCallback(
    (title: string, description?: string) => toast({ title, description, variant: 'success' }),
    [toast]
  )

  const error = useCallback(
    (title: string, description?: string) => toast({ title, description, variant: 'error' }),
    [toast]
  )

  const info = useCallback(
    (title: string, description?: string) => toast({ title, description, variant: 'info' }),
    [toast]
  )

  return (
    <ToastContext.Provider value={{ toast, success, error, info }}>
      {children}
      <div
        aria-live="polite"
        aria-atomic="true"
        className="pointer-events-none fixed bottom-4 right-4 z-[100] flex w-full max-w-sm flex-col gap-2.5 px-4 sm:px-0"
      >
        {items.map((item) => {
          const borderClass =
            item.variant === 'success'
              ? 'border-[#D1FF00] dark:border-[#D1FF00]'
              : item.variant === 'error'
              ? 'border-red-500'
              : 'border-[var(--bmt-border)]'

          return (
            <div
              key={item.id}
              role="status"
              className={`pointer-events-auto flex items-start gap-3 border-l-4 border bg-[var(--bmt-card)] p-3.5 shadow-2xl transition-all ${borderClass}`}
              style={{ borderRightColor: 'var(--bmt-border)', borderTopColor: 'var(--bmt-border)', borderBottomColor: 'var(--bmt-border)' }}
            >
              <div className="mt-0.5 shrink-0">
                {item.variant === 'success' && (
                  <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-[#D1FF00]" />
                )}
                {item.variant === 'error' && (
                  <AlertCircle className="h-4 w-4 text-red-500" />
                )}
                {item.variant === 'info' && (
                  <Info className="h-4 w-4 text-sky-500" />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-[var(--bmt-text)] leading-snug">
                  {item.title}
                </p>
                {item.description && (
                  <p className="mt-0.5 text-xs text-[var(--bmt-text-muted)] leading-relaxed break-words">
                    {item.description}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => dismiss(item.id)}
                className="shrink-0 p-0.5 text-[var(--bmt-text-muted)] hover:text-[var(--bmt-text)] transition-colors"
                aria-label="Dismiss notification"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          )
        })}
      </div>
    </ToastContext.Provider>
  )
}

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext)
  if (!ctx) throw new Error('useToast must be used inside ToastProvider')
  return ctx
}
