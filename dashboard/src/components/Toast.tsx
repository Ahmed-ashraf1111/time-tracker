import { createContext, useCallback, useContext, useRef, useState } from 'react'
import type { ReactNode } from 'react'

type ToastKind = 'success' | 'error' | 'info'

type ToastItem = {
  id: number
  message: string
  kind: ToastKind
}

type ToastContextValue = {
  show: (message: string, kind?: ToastKind) => void
}

const ToastContext = createContext<ToastContextValue>({ show: () => {} })

const TOAST_MS = 3200

// Full class names are written out so Tailwind can find them.
const KIND_STYLES: Record<ToastKind, { border: string; dot: string; shadow: string }> = {
  success: {
    border: 'border-success',
    dot: 'bg-success',
    shadow: '0 4px 14px rgba(16,185,129,0.4)',
  },
  error: {
    border: 'border-danger',
    dot: 'bg-danger',
    shadow: '0 4px 14px rgba(244,63,94,0.4)',
  },
  info: {
    border: 'border-info',
    dot: 'bg-info',
    shadow: '0 4px 14px rgba(56,189,248,0.4)',
  },
}

export function useToast() {
  return useContext(ToastContext)
}

// Provider that shows one toast at the top of the screen at a time.
export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<ToastItem | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)

  const show = useCallback((message: string, kind: ToastKind = 'info') => {
    if (timer.current) clearTimeout(timer.current)
    setToast({ id: Date.now(), message, kind })
    timer.current = setTimeout(() => setToast(null), TOAST_MS)
  }, [])

  const style = toast ? KIND_STYLES[toast.kind] : null

  return (
    <ToastContext.Provider value={{ show }}>
      {children}
      {toast && style ? (
        <div className="pointer-events-none fixed inset-x-4 top-4 z-50 flex justify-center">
          <div
            key={toast.id}
            role="status"
            className={`animate-rise flex max-w-md items-center gap-3 rounded-lg border bg-background-alt px-4 py-3 text-[15px] font-semibold text-text ${style.border}`}
            style={{ boxShadow: style.shadow }}
          >
            <span className={`h-2 w-2 shrink-0 rounded-full ${style.dot}`} />
            <span>{toast.message}</span>
          </div>
        </div>
      ) : null}
    </ToastContext.Provider>
  )
}