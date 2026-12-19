import { useCallback, useEffect, useState } from 'react'
import { api } from '../lib/api'
import { subscribeToClockEvents } from '../lib/realtime'
import type { EntriesPage, Summary, TimeEntry } from '../types'
import { EmptyState } from '../components/EmptyState'
import { ErrorState } from '../components/ErrorState'
import { GlassCard } from '../components/GlassCard'
import { LedDot } from '../components/LedDot'
import { Skeleton } from '../components/Skeleton'

type Stats = {
  clockedIn: TimeEntry[]
  weekHours: number
  weekOvertime: number
  lateToday: number
}

// Monday of the current week at 00:00 UTC, formatted like the report buckets.
function currentWeekBucket() {
  const now = new Date()
  const day = now.getUTCDay()
  const diff = day === 0 ? 6 : day - 1
  const monday = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - diff))
  return monday.toISOString().slice(0, 10)
}

function todayStartIso() {
  const now = new Date()
  return `${now.toISOString().slice(0, 10)}T00:00:00Z`
}

function formatTime(iso: string) {
  return new Date(iso).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })
}

type KpiProps = {
  label: string
  value: string
  color: string
  glow: string
  live?: boolean
}

function KpiCard({ label, value, color, glow, live }: KpiProps) {
  return (
    <GlassCard glowColor={glow}>
      <div className="flex items-center gap-2">
        <p className="text-[11px] font-semibold uppercase tracking-[1px] text-text-muted">{label}</p>
        {live ? <LedDot color={color} size={6} /> : null}
      </div>
      <p className="mt-2 text-[44px] font-bold leading-[52px] tabular-nums" style={{ color }}>
        {value}
      </p>
    </GlassCard>
  )
}

export function DashboardPage() {
  const [stats, setStats] = useState<Stats | null>(null)
  const [loading, setLoading] = useState(true)
  const [failed, setFailed] = useState(false)

  const load = useCallback((silent = false) => {
    if (!silent) setLoading(true)
    setFailed(false)
    Promise.all([
      api<EntriesPage>('/time-entries?pageSize=50'),
      api<Summary>('/reports/summary?period=week'),
      api<Summary>(`/reports/summary?period=day&from=${todayStartIso()}`),
    ])
      .then(([entries, week, day]) => {
        const bucket = currentWeekBucket()
        const lines = week.lines.filter((l) => l.bucket === bucket)
        setStats({
          clockedIn: entries.items.filter((e) => e.clock_out === null),
          weekHours: lines.reduce((sum, l) => sum + l.workedHours, 0),
          weekOvertime: lines.reduce((sum, l) => sum + l.overtimeHours, 0),
          lateToday: day.totals.lateArrivals,
        })
      })
      .catch(() => setFailed(true))
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => {
    load()
  }, [load])

  // Quietly refetch when a time entry or a break changes
  useEffect(() => {
    return subscribeToClockEvents(() => load(true))
  }, [load])

  if (failed) return <ErrorState message="Could not load the dashboard." onRetry={load} />

  if (loading || !stats) {
    return (
      <div className="flex flex-col gap-6">
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }, (_, i) => (
            <Skeleton key={i} height={130} radius={24} />
          ))}
        </div>
        <Skeleton height={260} radius={24} />
      </div>
    )
  }

  return (
    <div className="animate-rise flex flex-col gap-6">
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          label="Clocked in now"
          value={String(stats.clockedIn.length)}
          color="#10b981"
          glow="rgba(16,185,129,0.3)"
          live
        />
        <KpiCard
          label="Hours this week"
          value={stats.weekHours.toFixed(1)}
          color="#8b5cf6"
          glow="rgba(139,92,246,0.3)"
        />
        <KpiCard
          label="Overtime"
          value={stats.weekOvertime.toFixed(1)}
          color="#f59e0b"
          glow="rgba(245,158,11,0.3)"
        />
        <KpiCard
          label="Late arrivals today"
          value={String(stats.lateToday)}
          color="#22d3ee"
          glow="rgba(34,211,238,0.3)"
        />
      </div>

      <GlassCard padded={false}>
        <div className="flex items-center gap-2 border-b border-border px-4 py-3">
          <p className="text-[11px] font-semibold uppercase tracking-[1px] text-text-muted">Who is clocked in now</p>
          <LedDot color="#10b981" size={6} />
        </div>
        {stats.clockedIn.length === 0 ? (
          <EmptyState title="Nobody is clocked in" message="Employees will show up here once they clock in." />
        ) : (
          <ul>
            {stats.clockedIn.map((entry) => {
              const onBreak = entry.breaks.some((b) => b.end_at === null)
              return (
                <li
                  key={entry.id}
                  className="flex items-center justify-between border-b border-border px-4 py-3 last:border-b-0"
                >
                  <span className="font-medium text-text">{entry.profiles?.name ?? 'Unknown'}</span>
                  <span className="flex items-center gap-4 text-[15px] text-text-secondary">
                    Since {formatTime(entry.clock_in)}
                    <span className={onBreak ? 'text-warning' : 'text-success'}>
                      {onBreak ? 'On break' : 'Working'}
                    </span>
                  </span>
                </li>
              )
            })}
          </ul>
        )}
      </GlassCard>
    </div>
  )
}