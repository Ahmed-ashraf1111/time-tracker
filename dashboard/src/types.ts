export type Role = 'employee' | 'manager' | 'admin'
export type EntryStatus = 'pending' | 'approved' | 'corrected'
export type Period = 'day' | 'week' | 'month'

export type LoginResponse = {
  accessToken: string
  refreshToken: string
  expiresAt: number
}

export type Profile = {
  id: string
  name: string
  role: Role
  weeklyTargetHours: number
  avatarUrl: string | null
}

export type EntryBreak = {
  id: string
  start_at: string
  end_at: string | null
}

export type TimeEntry = {
  id: string
  user_id: string
  shift_id: string | null
  clock_in: string
  clock_out: string | null
  status: EntryStatus
  corrected_by: string | null
  correction_note: string | null
  approved_by: string | null
  approved_at: string | null
  profiles: { name: string } | null
  breaks: EntryBreak[]
}

export type EntriesPage = {
  page: number
  pageSize: number
  total: number
  items: TimeEntry[]
}

export type Shift = {
  id: string
  user_id: string
  planned_start: string
  planned_end: string
  location: string
  status: 'scheduled' | 'cancelled'
  profiles: { name: string } | null
}

export type SummaryLine = {
  userId: string
  name: string
  bucket: string
  workedHours: number
  overtimeHours: number
  lateArrivals: number
}

export type SummaryTotals = {
  workedHours: number
  overtimeHours: number
  lateArrivals: number
}

export type Summary = {
  period: Period
  totals: SummaryTotals
  lines: SummaryLine[]
}