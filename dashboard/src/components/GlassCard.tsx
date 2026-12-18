import { useLayoutEffect, useRef, useState } from 'react'
import type { CSSProperties, HTMLAttributes, ReactNode } from 'react'

type GlassCardProps = HTMLAttributes<HTMLDivElement> & {
  children: ReactNode
  glowColor?: string
  padded?: boolean
  // When true, a light band travels around the card edge (login card only).
  spin?: boolean
}

const SPIN_SECONDS = 5.2
// Layers stacked on top of each other, all ending at the same head position.
const LAYERS = 28
// Share of the full edge covered by the longest tail layer (percent).
const TAIL_SHARE = 25
const HEAD_SHARE = 0.8
const LAYER_OPACITY = 0.08
const RIM = 2
const RADIUS = 23

const plainRim =
  'linear-gradient(135deg, rgba(255,255,255,0.28), rgba(255,255,255,0.04) 50%, rgba(255,255,255,0.10))'

// Each layer has its own length, so the tail gets brighter toward the head
// without any seams between pieces. The last entry is the head.
const shares = [
  ...Array.from({ length: LAYERS }, (_, i) => (TAIL_SHARE * (LAYERS - i)) / LAYERS),
  HEAD_SHARE,
]

function RimBand() {
  const svgRef = useRef<SVGSVGElement>(null)
  const [size, setSize] = useState({ w: 0, h: 0 })

  // Measure the card with fractional sizes so the path matches the edge exactly.
  useLayoutEffect(() => {
    const el = svgRef.current
    if (!el) return
    const observer = new ResizeObserver((entries) => {
      const box = entries[0].contentRect
      setSize({ w: box.width, h: box.height })
    })
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  const ready = size.w > 0
  const w = Math.max(size.w - RIM, 0)
  const h = Math.max(size.h - RIM, 0)
  const r = RADIUS
  const x0 = RIM / 2
  const y0 = RIM / 2

  // Rounded rectangle drawn clockwise with explicit arcs.
  const d = [
    `M ${x0 + r} ${y0}`,
    `H ${x0 + w - r}`,
    `A ${r} ${r} 0 0 1 ${x0 + w} ${y0 + r}`,
    `V ${y0 + h - r}`,
    `A ${r} ${r} 0 0 1 ${x0 + w - r} ${y0 + h}`,
    `H ${x0 + r}`,
    `A ${r} ${r} 0 0 1 ${x0} ${y0 + h - r}`,
    `V ${y0 + r}`,
    `A ${r} ${r} 0 0 1 ${x0 + r} ${y0}`,
    'Z',
  ].join(' ')

  // Real length of the path in pixels, so no pathLength scaling is needed.
  const perimeter = 2 * (w - 2 * r) + 2 * (h - 2 * r) + 2 * Math.PI * r
  const lens = shares.map((s) => (perimeter * s) / 100)

  const css = lens
    .map(
      (len, i) =>
        `@keyframes tt-rim-${i} { from { stroke-dashoffset: ${len.toFixed(2)}; } to { stroke-dashoffset: ${(len - perimeter).toFixed(2)}; } }`,
    )
    .join('\n')

  const animated = (i: number): CSSProperties => ({
    animation: `tt-rim-${i} ${SPIN_SECONDS}s linear infinite`,
  })

  return (
    <svg
      ref={svgRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full"
    >
      {ready ? <style>{css}</style> : null}
      {ready
        ? lens.slice(0, LAYERS).map((len, i) => (
            <path
              key={i}
              d={d}
              fill="none"
              stroke="#22d3ee"
              strokeOpacity={LAYER_OPACITY}
              strokeWidth={RIM}
              strokeDasharray={`${len.toFixed(2)} ${(perimeter - len).toFixed(2)}`}
              style={animated(i)}
            />
          ))
        : null}
      {ready ? (
        <path
          d={d}
          fill="none"
          stroke="#a5f3fc"
          strokeWidth={RIM}
          strokeLinecap="round"
          strokeDasharray={`${lens[LAYERS].toFixed(2)} ${(perimeter - lens[LAYERS]).toFixed(2)}`}
          style={animated(LAYERS)}
        />
      ) : null}
    </svg>
  )
}

// Frosted card: outer layer carries the glow, a 2px rim wraps the inner surface.
export function GlassCard({
  children,
  glowColor,
  padded = true,
  spin = false,
  className = '',
  style,
  ...rest
}: GlassCardProps) {
  const outerShadow = glowColor ? `0 4px 24px ${glowColor}` : undefined

  return (
    <div
      {...rest}
      className={`relative rounded-xl ${className}`}
      style={{ boxShadow: outerShadow, ...style }}
    >
      <div
        className="relative overflow-hidden rounded-xl"
        style={{ background: plainRim }}
      >
        {spin ? <RimBand /> : null}

        <div className="relative m-0.5 overflow-hidden rounded-[22px] bg-background">
          <div className="absolute inset-0 bg-surface backdrop-blur-md" />
          {glowColor ? (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0"
              style={{
                background: `linear-gradient(135deg, ${glowColor}, transparent 80%)`,
                opacity: 0.25,
              }}
            />
          ) : null}
          <div className={`relative ${padded ? 'p-4' : ''}`}>{children}</div>
        </div>
      </div>
    </div>
  )
}