type LoaderProps = {
  size?: number
}

// Aurora Ripple: soft rings that expand and fade around a glowing core
export function Loader({ size = 40 }: LoaderProps) {
  return (
    <span
      role="status"
      aria-label="Loading"
      className="relative inline-flex items-center justify-center"
      style={{ width: size, height: size }}
    >
      <span
        className="animate-ripple absolute inset-0 rounded-full border-2"
        style={{ borderColor: 'var(--color-cyan)' }}
      />
      <span
        className="animate-ripple absolute inset-0 rounded-full border-2"
        style={{ borderColor: 'var(--color-violet)', animationDelay: '-0.8s' }}
      />
      <span
        className="rounded-full"
        style={{
          width: size * 0.3,
          height: size * 0.3,
          background: 'linear-gradient(135deg, var(--color-primary), var(--color-violet))',
          boxShadow: '0 0 14px var(--color-primary)',
        }}
      />
    </span>
  )
}