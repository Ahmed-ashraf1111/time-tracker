// Soft aurora glow behind every page. Kept dim on purpose so it stays easy on the eyes.
export function AuroraBackground() {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-background">
      <div
        className="animate-aurora-drift absolute -left-40 -top-40 h-[520px] w-[520px] rounded-full opacity-30 blur-[120px]"
        style={{ background: 'var(--color-aurora-a)' }}
      />
      <div
        className="animate-aurora-drift absolute -right-32 top-1/4 h-[460px] w-[460px] rounded-full opacity-25 blur-[120px]"
        style={{ background: 'var(--color-aurora-b)', animationDelay: '-8s' }}
      />
      <div
        className="animate-aurora-drift absolute -bottom-48 left-1/3 h-[480px] w-[480px] rounded-full opacity-20 blur-[130px]"
        style={{ background: 'var(--color-aurora-c)', animationDelay: '-15s' }}
      />
    </div>
  )
}