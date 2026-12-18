type EmptyStateProps = {
  title: string
  message?: string
}

// Clock illustration that floats gently, used when a list has no data.
export function EmptyState({ title, message }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center gap-3 px-6 py-12 text-center">
      <div className="animate-float">
        <svg width="96" height="96" viewBox="0 0 96 96" aria-hidden="true">
          <circle cx="48" cy="48" r="40" fill="var(--color-primary-soft)" stroke="var(--color-primary)" strokeWidth="2" />
          <circle cx="48" cy="48" r="3" fill="var(--color-cyan)" />
          <path
            d="M48 26 L48 48 L62 56"
            stroke="var(--color-cyan)"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />
        </svg>
      </div>
      <h3 className="text-xl font-semibold leading-[26px] text-text">{title}</h3>
      {message ? (
        <p className="max-w-sm text-[15px] leading-[22px] text-text-secondary">{message}</p>
      ) : null}
    </div>
  )
}