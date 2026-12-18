import { useCallback, useEffect, useState } from 'react'
import { Download } from 'lucide-react'
import { api, ApiError, downloadFile } from '../lib/api'
import type { Period, Summary, SummaryLine } from '../types'
import { Button } from '../components/Button'
import { EmptyState } from '../components/EmptyState'
import { ErrorState } from '../components/ErrorState'
import { GlassCard } from '../components/GlassCard'
import { Skeleton } from '../components/Skeleton'
import { useToast } from '../components/Toast'

const PERIODS: { value: Period; label: string }[] = [
  { value: 'day', label: 'Daily' },
  { value: 'week', label: 'Weekly' },
  { value: 'month', label: 'Monthly' },
]

// Report lines come back unsorted, so newest bucket first, then by name.
function sortLines(lines: SummaryLine[]) {
  return [...lines].sort((a, b) => b.bucket.localeCompare(a.bucket) || a.name.localeCompare(b.name))
}

type TotalProps = { label: string; value: string; color: string }

function TotalCard({ label, value, color }: TotalProps) {
  return (
    <GlassCard>
      <p className="text-[11px] font-semibold uppercase tracking-[1px] text-text-muted">{label}</p>
      <p className="mt-2 text-[28px] font-bold leading-[34px] tabular-nums" style={{ color }}>
        {value}
      </p>
    </GlassCard>
  )
}

export function ReportsPanel() {
  const toast = useToast()
  const [period, setPeriod] = useState<Period>('week')
  const [data, setData] = useState<Summary | null>(null)
  const [loading, setLoading] = useState(true)
  const [failed, setFailed] = useState(false)
  const [reloadKey, setReloadKey] = useState(0)
  const [exporting, setExporting] = useState(false)

  const reload = useCallback(() => setReloadKey((k) => k + 1), [])

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setFailed(false)
    api<Summary>(`/reports/summary?period=${period}`)
      .then((res) => {
        if (!cancelled) setData(res)
      })
      .catch(() => {
        if (!cancelled) setFailed(true)
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [period, reloadKey])

  async function exportCsv() {
    setExporting(true)
    try {
      await downloadFile(`/reports/export?period=${period}`, `time-report-${period}.csv`)
      toast.show('CSV exported', 'success')
    } catch (err) {
      toast.show(err instanceof ApiError ? err.message : 'Could not export the report', 'error')
    } finally {
      setExporting(false)
    }
  }

  const lines = data ? sortLines(data.lines) : []

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex gap-2">
          {PERIODS.map((p) => (
            <button
              key={p.value}
              type="button"
              onClick={() => setPeriod(p.value)}
              className={`h-10 rounded-lg border px-4 text-[15px] font-medium transition-colors active:scale-[0.97] ${
                period === p.value
                  ? 'border-primary/50 bg-primary-soft text-cyan'
                  : 'border-border text-text-muted hover:border-border-strong hover:text-text'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>

        <Button variant="ghost" loading={exporting} onClick={exportCsv}>
          <span className="inline-flex items-center gap-2">
            <Download size={18} />
            Export CSV
          </span>
        </Button>
      </div>

      {failed ? (
        <GlassCard padded={false}>
          <ErrorState message="Could not load the report." onRetry={reload} />
        </GlassCard>
      ) : loading && !data ? (
        <div className="flex flex-col gap-6">
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-3">
            {Array.from({ length: 3 }, (_, i) => (
              <Skeleton key={i} height={96} radius={24} />
            ))}
          </div>
          <Skeleton height={260} radius={24} />
        </div>
      ) : data ? (
        <div className={`flex flex-col gap-6 transition-opacity duration-200 ${loading ? 'opacity-50' : 'opacity-100'}`}>
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-3">
            <TotalCard label="Worked hours" value={data.totals.workedHours.toFixed(1)} color="#8b5cf6" />
            <TotalCard label="Overtime hours" value={data.totals.overtimeHours.toFixed(1)} color="#f59e0b" />
            <TotalCard label="Late arrivals" value={String(data.totals.lateArrivals)} color="#22d3ee" />
          </div>

          <GlassCard padded={false}>
            {lines.length === 0 ? (
              <EmptyState title="No report data" message="Closed time entries will show up here." />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[640px] text-left text-[15px]">
                  <thead>
                    <tr className="border-b border-border text-[11px] font-semibold uppercase tracking-[1px] text-text-muted">
                      <th className="px-4 py-3">Employee</th>
                      <th className="px-4 py-3">Period</th>
                      <th className="px-4 py-3 text-right">Worked</th>
                      <th className="px-4 py-3 text-right">Overtime</th>
                      <th className="px-4 py-3 text-right">Late</th>
                    </tr>
                  </thead>
                  <tbody>
                    {lines.map((line) => (
                      <tr
                        key={`${line.userId}-${line.bucket}`}
                        className="border-b border-border transition-colors last:border-b-0 hover:bg-primary/[0.08]"
                      >
                        <td className="px-4 py-3 font-medium text-text">{line.name}</td>
                        <td className="px-4 py-3 text-text-secondary">{line.bucket}</td>
                        <td className="px-4 py-3 text-right tabular-nums text-text">{line.workedHours.toFixed(1)}</td>
                        <td
                          className={`px-4 py-3 text-right tabular-nums ${line.overtimeHours > 0 ? 'text-warning' : 'text-text-muted'}`}
                        >
                          {line.overtimeHours.toFixed(1)}
                        </td>
                        <td className="px-4 py-3 text-right tabular-nums text-text-secondary">{line.lateArrivals}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </GlassCard>
        </div>
      ) : null}
    </div>
  )
}