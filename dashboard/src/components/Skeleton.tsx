import type { CSSProperties } from 'react'

type SkeletonProps = {
  width?: string | number
  height?: string | number
  radius?: string | number
  className?: string
  style?: CSSProperties
}

// Placeholder block with a light band that sweeps across it.
export function Skeleton({
  width = '100%',
  height = 16,
  radius = 12,
  className = '',
  style,
}: SkeletonProps) {
  return (
    <div
      aria-hidden="true"
      className={`relative overflow-hidden bg-skeleton ${className}`}
      style={{ width, height, borderRadius: radius, ...style }}
    >
      <div
        className="animate-sweep absolute inset-0"
        style={{
          background:
            'linear-gradient(90deg, transparent, var(--color-skeleton-highlight), transparent)',
        }}
      />
    </div>
  )
}