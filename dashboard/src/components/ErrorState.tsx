import { Button } from './Button'

type ErrorStateProps = {
  title?: string
  message?: string
  onRetry?: () => void
}

// Shown when a request fails: the icon pulses with an expanding ring.
export function ErrorState({
  title = 'Something went wrong',
  message = 'Please check your connection and try again.',
  onRetry,
}: ErrorStateProps) {
  return (
    <div className="flex flex-col items-center gap-3 px-6 py-8 text-center">
      <div className="relative flex h-24 w-24 items-center justify-center">
        <div className="animate-pulse-ring pointer-events-none absolute h-20 w-20 rounded-full border-2 border-danger" />
        <div className="animate-icon-pulse">
          <svg width="96" height="96" viewBox="0 0 96 96" aria-hidden="true">
            <circle cx="48" cy="48" r="40" fill="var(--color-danger-soft)" stroke="var(--color-danger)" strokeWidth="2" />
            <path d="M48 28 L48 52" stroke="var(--color-danger)" strokeWidth="4" strokeLinecap="round" />
            <circle cx="48" cy="64" r="3" fill="var(--color-danger)" />
          </svg>
        </div>
      </div>
      <h3 className="text-xl font-semibold leading-[26px] text-text">{title}</h3>
      <p className="max-w-sm text-[15px] leading-[22px] text-text-secondary">{message}</p>
      {onRetry ? (
        <Button variant="ghost" onClick={onRetry}>
          Try again
        </Button>
      ) : null}
    </div>
  )
}