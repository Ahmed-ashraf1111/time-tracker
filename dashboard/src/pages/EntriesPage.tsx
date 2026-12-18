import { useCallback, useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { Check, Pencil } from 'lucide-react'
import { api, ApiError } from '../lib/api'
import type { EntriesPage as EntriesResponse, EntryStatus, Summary, TimeEntry } from '../types'
import { Button } from '../components/Button'
import { EmptyState } from '../components/EmptyState'
import { ErrorState } from '../components/ErrorState'
import { GlassCard } from '../components/GlassCard'
import { LedDot } from '../components/LedDot'
import { Modal } from '../components/Modal'
import { Skeleton } from '../components/Skeleton'
import { StatusBadge } from '../components/StatusBadge'
import { useToast } from '../components/Toast'

const PAGE_SIZE = 10

type Employee = { id: string; name: string }

const fieldClass =
  'h-11 rounded-lg border border-border bg-[rgba(6,8,24,0.55)] px-3 text-[15px] text-text outline-none transition-colors [color-scheme:dark] hover:border-border-strong focus:border-primary'

// Backend wants ISO strings without milliseconds.
function toIso(date: Date) {
  return date.toISOString().replace(/\.\d{3}Z$/, 'Z')
}

// Value for <input type="datetime-local"> in the browser's own time zone.
function toLocalInput(iso: string | null) {
  if (!iso) return ''
  const d = new Date(iso)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}

function formatTime(iso: string) {
  return new Date(iso).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })
}

type CorrectModalProps = {
  entry: TimeEntry
  onClose: () => void
  onSaved: () => void
}

function CorrectModal({ entry, onClose, onSaved }: CorrectModalProps) {
  const toast = useToast()
  const initialIn = toLocalInput(entry.clock_in)
  const initialOut = toLocalInput(entry.clock_out)
  const [clockIn, setClockIn] = useState(initialIn)
  const [clockOut, setClockOut] = useState(initialOut)
  const [note, setNote] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setError('')

    const trimmed = note.trim()
    if (trimmed.length < 3) {
      setError('Please add a note of at least 3 characters.')
      return
    }

    const body: Record<string, string> = { note: trimmed }
    if (clockIn !== initialIn) body.clockIn = toIso(new Date(clockIn))
    if (clockOut && clockOut !== initialOut) body.clockOut = toIso(new Date(clockOut))
    if (!body.clockIn && !body.clockOut) {
      setError('Change the clock in or clock out time first.')
      return
    }
    if (clockOut && new Date(clockOut).getTime() <= new Date(clockIn).getTime()) {
      setError('Clock out must be after clock in.')
      return
    }

    setSaving(true)
    try {
      await api<TimeEntry>(`/time-entries/${entry.id}`, {
        method: 'PATCH',
        body: JSON.stringify(body),
      })
      toast.show('Entry corrected', 'success')
      onSaved()
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not save the correction.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal title="Correct entry" onClose={onClose}>
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <p className="text-[15px] text-text-secondary">{entry.profiles?.name ?? 'Unknown employee'}</p>

        <label className="flex flex-col gap-1.5 text-[11px] font-semibold uppercase tracking-[1px] text-text-muted">
          Clock in
          <input
            type="datetime-local"
            required
            value={clockIn}
            onChange={(e) => setClockIn(e.target.value)}
            className={fieldClass}
          />
        </label>

        <label className="flex flex-col gap-1.5 text-[11px] font-semibold uppercase tracking-[1px] text-text-muted">
          Clock out
          <input
            type="datetime-local"
            value={clockOut}
            onChange={(e) => setClockOut(e.target.value)}
            className={fieldClass}
          />
        </label>

        <label className="flex flex-col gap-1.5 text-[11px] font-semibold uppercase tracking-[1px] text-text-muted">
          Note (required)
          <textarea
            rows={3}
            maxLength={500}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Why is this entry being corrected?"
            className="rounded-lg border border-border bg-[rgba(6,8,24,0.55)] px-3 py-2.5 text-[15px] normal-case tracking-normal text-text outline-none transition-colors hover:border-border-strong focus:border-primary"
          />
        </label>

        {error ? (
          <p className="animate-rise rounded-lg bg-danger-soft px-3 py-2 text-sm text-[#fda4af]">{error}</p>
        ) : null}

        <div className="flex justify-end gap-3">
          <Button type="button" variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" loading={saving}>
            Save correction
          </Button>
        </div>
      </form>
    </Modal>
  )
}

export function EntriesPage() {
  const toast = useToast()
  const [data, setData] = useState<EntriesResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [failed, setFailed] = useState(false)
  const [reloadKey, setReloadKey] = useState(0)

  const [page, setPage] = useState(1)
  const [userId, setUserId] = useState('')
  const [status, setStatus] = useState<EntryStatus | ''>('')
  const [fromDate, setFromDate] = useState('')
  const [toDate, setToDate] = useState('')

  const [employees, setEmployees] = useState<Employee[]>([])
  const [correcting, setCorrecting] = useState<TimeEntry | null>(null)
  const [approvingId, setApprovingId] = useState<string | null>(null)

  const reload = useCallback(() => setReloadKey((k) => k + 1), [])

  // The API has no employees endpoint, so names come from the monthly report.
  useEffect(() => {
    api<Summary>('/reports/summary?period=month')
      .then((res) => {
        const seen = new Map<string, string>()
        res.lines.forEach((line) => seen.set(line.userId, line.name))
        const list = Array.from(seen, ([id, name]) => ({ id, name }))
        list.sort((a, b) => a.name.localeCompare(b.name))
        setEmployees(list)
      })
      .catch(() => setEmployees([]))
  }, [])

  useEffect(() => {
    let cancelled = false
    const params = new URLSearchParams({ page: String(page), pageSize: String(PAGE_SIZE) })
    if (userId) params.set('userId', userId)
    if (status) params.set('status', status)
    if (fromDate) params.set('from', toIso(new Date(`${fromDate}T00:00:00`)))
    if (toDate) params.set('to', toIso(new Date(`${toDate}T23:59:59`)))

    setLoading(true)
    setFailed(false)
    api<EntriesResponse>(`/time-entries?${params.toString()}`)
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
  }, [page, userId, status, fromDate, toDate, reloadKey])

  async function approve(entry: TimeEntry) {
    setApprovingId(entry.id)
    try {
      await api<TimeEntry>(`/time-entries/${entry.id}/approve`, { method: 'PATCH' })
      toast.show('Entry approved', 'success')
      reload()
    } catch (err) {
      toast.show(err instanceof ApiError ? err.message : 'Could not approve the entry', 'error')
    } finally {
      setApprovingId(null)
    }
  }

  function clearFilters() {
    setUserId('')
    setStatus('')
    setFromDate('')
    setToDate('')
    setPage(1)
  }

  const items = data?.items ?? []
  const totalPages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1
  const hasFilters = Boolean(userId || status || fromDate || toDate)

  return (
    <div className="animate-rise flex flex-col gap-6">
      <GlassCard padded={false}>
        <div className="flex flex-wrap items-end gap-4 p-4">
          <label className="flex flex-col gap-1.5 text-[11px] font-semibold uppercase tracking-[1px] text-text-muted">
            Employee
            <select
              value={userId}
              onChange={(e) => {
                setUserId(e.target.value)
                setPage(1)
              }}
              className={`${fieldClass} min-w-[180px]`}
            >
              <option value="">All employees</option>
              {employees.map((emp) => (
                <option key={emp.id} value={emp.id}>
                  {emp.name}
                </option>
              ))}
            </select>
          </label>

          <label className="flex flex-col gap-1.5 text-[11px] font-semibold uppercase tracking-[1px] text-text-muted">
            Status
            <select
              value={status}
              onChange={(e) => {
                setStatus(e.target.value as EntryStatus | '')
                setPage(1)
              }}
              className={`${fieldClass} min-w-[150px]`}
            >
              <option value="">All statuses</option>
              <option value="pending">Pending</option>
              <option value="approved">Approved</option>
              <option value="corrected">Corrected</option>
            </select>
          </label>

          <label className="flex flex-col gap-1.5 text-[11px] font-semibold uppercase tracking-[1px] text-text-muted">
            From
            <input
              type="date"
              value={fromDate}
              onChange={(e) => {
                setFromDate(e.target.value)
                setPage(1)
              }}
              className={fieldClass}
            />
          </label>

          <label className="flex flex-col gap-1.5 text-[11px] font-semibold uppercase tracking-[1px] text-text-muted">
            To
            <input
              type="date"
              value={toDate}
              onChange={(e) => {
                setToDate(e.target.value)
                setPage(1)
              }}
              className={fieldClass}
            />
          </label>

          {hasFilters ? (
            <button
              type="button"
              onClick={clearFilters}
              className="h-11 px-2 text-[15px] font-medium text-cyan transition-opacity hover:opacity-80"
            >
              Clear filters
            </button>
          ) : null}
        </div>
      </GlassCard>

      <GlassCard padded={false}>
        {failed ? (
          <ErrorState message="Could not load time entries." onRetry={reload} />
        ) : loading && !data ? (
          <div className="flex flex-col gap-3 p-4">
            {Array.from({ length: 6 }, (_, i) => (
              <Skeleton key={i} height={44} />
            ))}
          </div>
        ) : items.length === 0 ? (
          <EmptyState
            title="No time entries"
            message={hasFilters ? 'Nothing matches these filters.' : 'Entries will show up here once employees clock in.'}
          />
        ) : (
          <div className={`overflow-x-auto transition-opacity duration-200 ${loading ? 'opacity-50' : 'opacity-100'}`}>
            <table className="w-full min-w-[820px] text-left text-[15px]">
              <thead>
                <tr className="border-b border-border text-[11px] font-semibold uppercase tracking-[1px] text-text-muted">
                  <th className="px-4 py-3">Employee</th>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">Clock in</th>
                  <th className="px-4 py-3">Clock out</th>
                  <th className="px-4 py-3">Breaks</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {items.map((entry) => (
                  <tr key={entry.id} className="border-b border-border last:border-b-0 transition-colors hover:bg-primary/[0.08]">
                    <td className="px-4 py-3 font-medium text-text">{entry.profiles?.name ?? 'Unknown'}</td>
                    <td className="px-4 py-3 text-text-secondary">{formatDate(entry.clock_in)}</td>
                    <td className="px-4 py-3 text-text-secondary">{formatTime(entry.clock_in)}</td>
                    <td className="px-4 py-3 text-text-secondary">
                      {entry.clock_out ? (
                        formatTime(entry.clock_out)
                      ) : (
                        <span className="inline-flex items-center gap-2 text-success">
                          <LedDot color="#10b981" size={6} />
                          In progress
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-text-secondary">{entry.breaks.length}</td>
                    <td className="px-4 py-3">
                      <StatusBadge status={entry.status} />
                      {entry.correction_note ? (
                        <p className="mt-1 max-w-[220px] truncate text-xs text-text-muted" title={entry.correction_note}>
                          {entry.correction_note}
                        </p>
                      ) : null}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-2">
                        {entry.clock_out && entry.status !== 'approved' ? (
                          <button
                            type="button"
                            disabled={approvingId === entry.id}
                            onClick={() => approve(entry)}
                            className="inline-flex h-9 items-center gap-1.5 rounded-md border border-success/60 bg-success-soft px-3 text-sm font-semibold text-success transition-colors hover:border-success active:scale-[0.97] disabled:opacity-50"
                          >
                            <Check size={16} />
                            Approve
                          </button>
                        ) : null}
                        <button
                          type="button"
                          onClick={() => setCorrecting(entry)}
                          className="inline-flex h-9 items-center gap-1.5 rounded-md border border-border px-3 text-sm font-semibold text-text-secondary transition-colors hover:border-border-strong hover:text-text active:scale-[0.97]"
                        >
                          <Pencil size={16} />
                          Correct
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </GlassCard>

      {data && data.total > 0 && !failed ? (
        <div className="flex items-center justify-between text-[15px] text-text-secondary">
          <span>
            Page {data.page} of {totalPages} ({data.total} entries)
          </span>
          <div className="flex gap-3">
            <Button variant="ghost" disabled={page <= 1 || loading} onClick={() => setPage((p) => p - 1)}>
              Previous
            </Button>
            <Button variant="ghost" disabled={page >= totalPages || loading} onClick={() => setPage((p) => p + 1)}>
              Next
            </Button>
          </div>
        </div>
      ) : null}

      {correcting ? (
        <CorrectModal
          entry={correcting}
          onClose={() => setCorrecting(null)}
          onSaved={() => {
            setCorrecting(null)
            reload()
          }}
        />
      ) : null}
    </div>
  )
}