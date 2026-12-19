// Shapes returned by the backend. Entry fields are snake_case, computed fields are camelCase.

export type Break = {
  id: string;
  time_entry_id: string;
  start_at: string;
  end_at: string | null;
};

export type EntryShift = {
  location: string | null;
  planned_start: string;
  planned_end: string;
};

export type TimeEntry = {
  id: string;
  user_id: string;
  shift_id: string | null;
  clock_in: string;
  clock_out: string | null;
  status: 'pending' | 'approved' | 'corrected';
  corrected_by: string | null;
  correction_note: string | null;
  approved_by: string | null;
  approved_at: string | null;
};

// Returned by GET /time-entries/current when an entry is open.
export type CurrentEntry = TimeEntry & {
  breaks: Break[];
  shifts: EntryShift | null;
};

// Returned by POST /time-entries/clock-out.
export type ClockOutResult = TimeEntry & {
  workedMinutes: number;
  breakMinutes: number;
  breakWarning: string | null;
};

export type Shift = {
  id: string;
  user_id: string;
  planned_start: string;
  planned_end: string;
  location: string | null;
  status: 'scheduled' | 'cancelled';
};

export type BreakRule = {
  minWorkMinutes: number;
  requiredBreakMinutes: number;
};

// Breaks inside GET /time-entries/my come without time_entry_id.
export type HistoryBreak = {
  id: string;
  start_at: string;
  end_at: string | null;
};

export type HistoryEntry = TimeEntry & { breaks: HistoryBreak[] };

export type HistoryPage = {
  page: number;
  pageSize: number;
  total: number;
  items: HistoryEntry[];
};