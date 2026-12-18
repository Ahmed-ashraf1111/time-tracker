type LedDotProps = {
  color: string
  size?: number
}

// Small status light: a glowing core with a soft ring that expands and fades.
export function LedDot({ color, size = 8 }: LedDotProps) {
  return (
    <span
      aria-hidden="true"
      className="relative inline-flex shrink-0 items-center justify-center"
      style={{ width: size * 3, height: size * 3 }}
    >
      <span
        className="absolute animate-led rounded-full"
        style={{ width: size, height: size, backgroundColor: color }}
      />
      <span
        className="relative rounded-full"
        style={{
          width: size,
          height: size,
          backgroundColor: color,
          boxShadow: `0 0 6px ${color}`,
        }}
      />
    </span>
  )
}