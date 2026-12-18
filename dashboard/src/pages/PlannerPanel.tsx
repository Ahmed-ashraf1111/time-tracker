import { useCallback, useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { ChevronLeft, ChevronRight, Pencil, Plus, X } from 'lucide-react'
import { api, ApiError } from '../lib/api'
import type { Shift, Summary } from '../types'
import { Button } from '../components/Button'
import { ErrorState } from '../components/ErrorState'
import { GlassCard } from '../components/GlassCard'
import { Modal } from '../components/Modal'
import { Skeleton } from '../components/Skeleton'
import { useToast } from '../components/Toast'

type Employee = { id: string; name: string }

const fieldClass =
  'h-11 rounded-lg border border-border bg-[rgba(6,8,24,0.55)] px-3 text-[15px] text-text outline-none transition-colors [color-scheme:dark] hover:border-border-strong focus:border-primary'

// Backend wants ISO strings without milliseconds.
function toIso(date: Date) {
  return date.toISOString().replace(/\.\d{3}Z$/, 'Z')
}

function pad(n: number) {
  return String(n).padStart(2, '0')
}

// Value for <input type="date"> in the browser's own time zone.
function toDateInput(d: Date) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

function toTimeInput(d: Date) {
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`
}

// Monday of the week that contains the given date, at 00:00 local time.
function startOfWeek(date: Date) {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate())
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7))
  return d
}

function addDays(date: Date, n: number) {
  const d = new Date(date)
  d.setDate(d.getDate() + n)
  return d
}

function formatTime(iso: string) {
  return new Date(iso).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })
}

function formatShort(d: Date) {
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}

type ShiftModalProps = {
  employees: Employee[]
  shift: Shift | null
  defaultDate: string
  onClose: () => void
  onSaved: () => void
}

function ShiftModal({ employees, shift, defaultDate, onClose, onSaved }: ShiftModalProps) {
  const toast = useToast()
  const startDate = shift ? new Date(shift.planned_start) : null
  const endDate = shift ? new Date(shift.planned_end) : null

  const [userId, setUserId] = useState(shift?.user_id ?? '')
  const [date, setDate] = useState(startDate ? toDateInput(startDate) : defaultDate)
  const [start, setStart] = useState(startDate ? toTimeInput(startDate) : '09:00')
  const [end, setEnd] = useState(endDate ? toTimeInput(endDate) : '17:00')
  const [location, setLocation] = useState(shift?.location ?? 'Main office')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setError('')

    if (!userId || !date || !start || !end) {
      setError('Please fill in the employee, date and times.')
      return
    }

    const plannedStart = new Date(`${date}T${start}`)
    let plannedEnd = new Date(`${date}T${end}`)
    // An end time before the start means the shift finishes the next day.
    if (plannedEnd.getTime() <= plannedStart.getTime()) plannedEnd = addDays(plannedEnd, 1)

    const body: Record<string, string> = {
      plannedStart: toIso(plannedStart),
      plannedEnd: toIso(plannedEnd),
    }
    if (!shift) body.userId = userId
    if (location.trim()) body.location = location.trim()

    setSaving(true)
    try {
      await api<Shift>(shift ? `/shifts/${shift.id}` : '/shifts', {
        method: shift ? 'PATCH' : 'POST',
        body: JSON.stringify(body),
      })
      toast.show(shift ? 'Shift updated' : 'Shift created', 'success')
      onSaved()
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not save the shift.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal title={shift ? 'Edit shift' : 'Add shift'} onClose={onClose}>
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <label className="flex flex-col gap-1.5 text-[11px] font-semibold uppercase tracking-[1px] text-text-muted">
          Employee
          <select
            value={userId}
            disabled={Boolean(shift)}
            onChange={(e) => setUserId(e.target.value)}
            className={`${fieldClass} disabled:opacity-60`}
          >
            <option value="">Select an employee</option>
            {employees.map((emp) => (
              <option key={emp.id} value={emp.id}>
                {emp.name}
              </option>
            ))}
          </select>
        </label>

        <label className="flex flex-col gap-1.5 text-[11px] font-semibold uppercase tracking-[1px] text-text-muted">
          Date
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className={fieldClass} />
        </label>

        <div className="grid grid-cols-2 gap-4">
          <label className="flex flex-col gap-1.5 text-[11px] font-semibold uppercase tracking-[1px] text-text-muted">
            Start
            <input type="time" value={start} onChange={(e) => setStart(e.target.value)} className={fieldClass} />
          </label>
          <label className="flex flex-col gap-1.5 text-[11px] font-semibold uppercase tracking-[1px] text-text-muted">
            End
            <input type="time" value={end} onChange={(e) => setEnd(e.target.value)} className={fieldClass} />
          </label>
        </div>

        <label className="flex flex-col gap-1.5 text-[11px] font-semibold uppercase tracking-[1px] text-text-muted">
          Location
          <input
            type="text"
            maxLength={120}
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            className={fieldClass}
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
            {shift ? 'Save changes' : 'Create shift'}
          </Button>
        </div>
      </form>
    </Modal>
  )
}

export function PlannerPanel() {
  const toast = useToast()
  const [weekStart, setWeekStart] = useState(() => startOfWeek(new Date()))
  const [shifts, setShifts] = useState<Shift[] | null>(null)
  const [loading, setLoading] = useState(true)
  const [failed, setFailed] = useState(false)
  const [reloadKey, setReloadKey] = useState(0)

  const [employees, setEmployees] = useState<Employee[]>([])
  const [adding, setAdding] = useState(false)
  const [editing, setEditing] = useState<Shift | null>(null)
  const [cancellingId, setCancellingId] = useState<string | null>(null)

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
    const params = new URLSearchParams({
      from: toIso(weekStart),
      to: toIso(addDays(weekStart, 7)),
    })

    setLoading(true)
    setFailed(false)
    api<Shift[]>(`/shifts?${params.toString()}`)
      .then((res) => {
        if (!cancelled) setShifts(res)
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
  }, [weekStart, reloadKey])

  async function cancelShift(shift: Shift) {
    setCancellingId(shift.id)
    try {
      await api<Shift>(`/shifts/${shift.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status: 'cancelled' }),
      })
      toast.show('Shift cancelled', 'info')
      reload()
    } catch (err) {
      toast.show(err instanceof ApiError ? err.message : 'Could not cancel the shift', 'error')
    } finally {
      setCancellingId(null)
    }
  }

  const days = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i))
  const todayKey = toDateInput(new Date())

  const byDay = new Map<string, Shift[]>()
  ;(shifts ?? []).forEach((shift) => {
    const key = toDateInput(new Date(shift.planned_start))
    byDay.set(key, [...(byDay.get(key) ?? []), shift])
  })

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            aria-label="Previous week"
            onClick={() => setWeekStart(addDays(weekStart, -7))}
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-border text-text-secondary transition-colors hover:border-border-strong hover:text-text active:scale-[0.97]"
          >
            <ChevronLeft size={20} />
          </button>
          <span className="min-w-[160px] text-center text-[15px] font-semibold text-text">
            {formatShort(weekStart)} - {formatShort(addDays(weekStart, 6))}
          </span>
          <button
            type="button"
            aria-label="Next week"
            onClick={() => setWeekStart(addDays(weekStart, 7))}
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-border text-text-secondary transition-colors hover:border-border-strong hover:text-text active:scale-[0.97]"
          >
            <ChevronRight size={20} />
          </button>
          <Button variant="ghost" onClick={() => setWeekStart(startOfWeek(new Date()))}>
            This week
          </Button>
        </div>

        <Button onClick={() => setAdding(true)}>
          <span className="inline-flex items-center gap-2">
            <Plus size={18} />
            Add shift
          </span>
        </Button>
      </div>

      {failed ? (
        <GlassCard padded={false}>
          <ErrorState message="Could not load the shifts." onRetry={reload} />
        </GlassCard>
      ) : loading && !shifts ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-7">
          {Array.from({ length: 7 }, (_, i) => (
            <Skeleton key={i} height={220} radius={24} />
          ))}
        </div>
      ) : (
        <div
          className={`grid grid-cols-1 gap-4 transition-opacity duration-200 md:grid-cols-2 xl:grid-cols-7 ${loading ? 'opacity-50' : 'opacity-100'}`}
        >
          {days.map((day) => {
            const key = toDateInput(day)
            const dayShifts = byDay.get(key) ?? []
            const isToday = key === todayKey

            return (
              <GlassCard key={key} padded={false} glowColor={isToday ? 'rgba(34,211,238,0.25)' : undefined}>
                <div className="flex min-h-[220px] flex-col gap-3 p-3">
                  <div className="flex items-baseline justify-between">
                    <span
                      className={`text-[11px] font-semibold uppercase tracking-[1px] ${isToday ? 'text-cyan' : 'text-text-muted'}`}
                    >
                      {day.toLocaleDateString('en-US', { weekday: 'short' })}
                    </span>
                    <span className="text-[15px] font-semibold text-text">{formatShort(day)}</span>
                  </div>

                  {dayShifts.length === 0 ? (
                    <p className="text-sm text-text-muted">No shifts</p>
                  ) : (
                    dayShifts.map((shift) => {
                      const isCancelled = shift.status === 'cancelled'
                      return (
                        <div
                          key={shift.id}
                          className={`flex flex-col gap-1 rounded-lg border border-border bg-primary-soft px-3 py-2 ${isCancelled ? 'opacity-50' : ''}`}
                        >
                          <span className={`text-[15px] font-semibold text-text ${isCancelled ? 'line-through' : ''}`}>
                            {shift.profiles?.name ?? 'Unknown'}
                          </span>
                          <span className="text-sm text-cyan">
                            {formatTime(shift.planned_start)} - {formatTime(shift.planned_end)}
                          </span>
                          <span className="text-xs text-text-muted">{shift.location}</span>
                          {isCancelled ? (
                            <span className="text-xs font-semibold uppercase tracking-[1px] text-danger">Cancelled</span>
                          ) : (
                            <div className="mt-1 flex gap-2">
                              <button
                                type="button"
                                aria-label="Edit shift"
                                onClick={() => setEditing(shift)}
                                className="flex h-8 w-8 items-center justify-center rounded-md border border-border text-text-secondary transition-colors hover:border-border-strong hover:text-text active:scale-[0.97]"
                              >
                                <Pencil size={14} />
                              </button>
                              <button
                                type="button"
                                aria-label="Cancel shift"
                                disabled={cancellingId === shift.id}
                                onClick={() => cancelShift(shift)}
                                className="flex h-8 w-8 items-center justify-center rounded-md border border-border text-text-secondary transition-colors hover:border-danger hover:text-danger active:scale-[0.97] disabled:opacity-50"
                              >
                                <X size={14} />
                              </button>
                            </div>
                          )}
                        </div>
                      )
                    })
                  )}
                </div>
              </GlassCard>
            )
          })}
        </div>
      )}

      {adding || editing ? (
        <ShiftModal
          employees={employees}
          shift={editing}
          defaultDate={toDateInput(weekStart)}
          onClose={() => {
            setAdding(false)
            setEditing(null)
          }}
          onSaved={() => {
            setAdding(false)
            setEditing(null)
            reload()
          }}
        />
      ) : null}
    </div>
  )
}