import { useEffect } from 'react'
import type { ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { X } from 'lucide-react'
import { GlassCard } from './GlassCard'

type ModalProps = {
  title: string
  onClose: () => void
  children: ReactNode
}

// Centered dialog over a dark overlay. Closes on Escape or a click outside.
// Rendered in a portal so page transforms cannot shift the fixed overlay.
export function Modal({ title, onClose, children }: ModalProps) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  return createPortal(
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-overlay p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div className="animate-rise w-full max-w-md">
        <GlassCard glowColor="rgba(99,102,241,0.35)" padded={false}>
          <div role="dialog" aria-label={title} className="flex flex-col gap-4 p-6">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-semibold leading-[26px] text-text">{title}</h2>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close"
                className="rounded-md p-1 text-text-muted transition-colors hover:text-text"
              >
                <X size={20} />
              </button>
            </div>
            {children}
          </div>
        </GlassCard>
      </div>
    </div>,
    document.body,
  )
}