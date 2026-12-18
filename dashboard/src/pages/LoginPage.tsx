import { useState } from 'react'
import type { FormEvent, InputHTMLAttributes } from 'react'
import { AlertCircle } from 'lucide-react'
import { AuroraBackground } from '../components/AuroraBackground'
import { Button } from '../components/Button'
import { GlassCard } from '../components/GlassCard'
import { LedDot } from '../components/LedDot'
import { ApiError } from '../lib/api'
import { useAuth } from '../context/AuthContext'

const inputClass =
  'h-[52px] w-full rounded-lg border border-border bg-[rgba(6,8,24,0.55)] px-4 text-[15px] font-medium text-text ' +
  'placeholder:text-text-muted outline-none transition-all duration-200 ' +
  'hover:border-border-strong focus:border-primary focus:shadow-[0_0_0_3px_rgba(99,102,241,0.25)]'

// Labelled input: the label turns cyan while the field is focused (same as the mobile app).
function Field({ label, ...props }: InputHTMLAttributes<HTMLInputElement> & { label: string }) {
  return (
    <label className="group block">
      <span className="mb-2 block text-[11px] font-semibold uppercase leading-[14px] tracking-[1px] text-text-muted transition-colors duration-200 group-focus-within:text-cyan">
        {label}
      </span>
      <input {...props} className={inputClass} />
    </label>
  )
}

export function LoginPage() {
  const { login, expiredNotice, dismissExpiredNotice } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (loading) return
    dismissExpiredNotice()

    if (!email.trim() || !password) {
      setError('Enter your email and password')
      return
    }

    setError(null)
    setLoading(true)
    try {
      await login(email.trim(), password)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Something went wrong. Please try again.')
      setLoading(false)
    }
  }

  const message = error ?? (expiredNotice ? 'Your session has expired. Please sign in again.' : null)

  return (
    <div className="relative flex min-h-screen items-center justify-center px-4 py-10">
      <AuroraBackground />

      <div className="flex w-full max-w-[420px] flex-col gap-6">
        <header className="animate-rise flex flex-col gap-2">
          <div className="flex items-center gap-1">
            <LedDot color="#22d3ee" size={6} />
            <span className="text-[11px] font-semibold uppercase leading-[14px] tracking-[1px] text-cyan">
              Time Tracker
            </span>
          </div>
          <h1 className="text-[28px] font-bold leading-[34px] text-text">Welcome back</h1>
          <p className="text-[15px] leading-[22px] text-text-secondary">
            Sign in to the manager dashboard.
          </p>
        </header>

        <div className="animate-rise" style={{ animationDelay: '100ms' }}>
          <GlassCard glowColor="rgba(99,102,241,0.35)" padded={false} spin>
            <form onSubmit={handleSubmit} className="flex flex-col gap-4 p-6" noValidate>
              <Field
                label="Email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@example.com"
              />

              <Field
                label="Password"
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Your password"
              />

              {message && (
                <div
                  role="alert"
                  className="animate-rise flex items-start gap-2 rounded-md border border-danger/40 bg-danger-soft px-3 py-2.5 text-sm text-[#fda4af]"
                >
                  <AlertCircle size={17} className="mt-0.5 shrink-0" />
                  <span>{message}</span>
                </div>
              )}

              <Button type="submit" loading={loading} className="mt-1 w-full">
                Sign in
              </Button>
            </form>
          </GlassCard>
        </div>

        <p
          className="animate-rise text-center text-[15px] leading-[22px] text-text-secondary"
          style={{ animationDelay: '200ms' }}
        >
          Access is limited to managers and admins.
        </p>
      </div>
    </div>
  )
}