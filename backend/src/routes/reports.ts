import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { requireAuth, requireStaff } from "../auth.js";
import { supabaseAdmin } from "../supabase.js";

const reportQuery = z.object({
  period: z.enum(["day", "week", "month"]).default("week"),
  from: z.string().datetime({ offset: true }).optional(),
  to: z.string().datetime({ offset: true }).optional(),
  userId: z.string().uuid().optional(),
});

// A clock-in later than this many minutes after the planned start counts as late
const LATE_GRACE_MINUTES = 5;

interface Row {
  user_id: string;
  shift_id: string | null;
  clock_in: string;
  clock_out: string | null;
  profiles: { name: string; weekly_target_hours: number } | null;
  shifts: { planned_start: string; planned_end: string } | null;
  breaks: { start_at: string; end_at: string | null }[];
}

export interface SummaryLine {
  userId: string;
  name: string;
  bucket: string;
  workedHours: number;
  overtimeHours: number;
  lateArrivals: number;
}

// Monday of the week (UTC) as YYYY-MM-DD
function weekStart(d: Date): string {
  const x = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
  const day = (x.getUTCDay() + 6) % 7;
  x.setUTCDate(x.getUTCDate() - day);
  return x.toISOString().slice(0, 10);
}

function bucketOf(d: Date, period: "day" | "week" | "month"): string {
  const iso = d.toISOString();
  if (period === "day") return iso.slice(0, 10);
  if (period === "month") return iso.slice(0, 7);
  return weekStart(d);
}

function workedMinutes(r: Row): number {
  if (!r.clock_out) return 0;
  const total = new Date(r.clock_out).getTime() - new Date(r.clock_in).getTime();
  const paused = r.breaks.reduce(
    (sum, b) =>
      b.end_at ? sum + (new Date(b.end_at).getTime() - new Date(b.start_at).getTime()) : sum,
    0
  );
  return Math.max(0, Math.round((total - paused) / 60000));
}

async function buildSummary(q: z.infer<typeof reportQuery>): Promise<SummaryLine[]> {
  let query = supabaseAdmin
    .from("time_entries")
    .select(
      "user_id, shift_id, clock_in, clock_out, profiles!time_entries_user_id_fkey(name, weekly_target_hours), shifts(planned_start, planned_end), breaks(start_at, end_at)"
    )
    .order("clock_in", { ascending: true });
  if (q.userId) query = query.eq("user_id", q.userId);
  if (q.from) query = query.gte("clock_in", q.from);
  if (q.to) query = query.lte("clock_in", q.to);

  const { data, error } = await query;
  if (error) throw error;
  const rows = (data ?? []) as unknown as Row[];

  const lines = new Map<string, { line: SummaryLine; minutes: number; overtimeMinutes: number }>();
  // Late arrival is counted once per shift (the first clock-in); rows are ordered by clock_in
  const lateCounted = new Set<string>();
  for (const r of rows) {
    const bucket = bucketOf(new Date(r.clock_in), q.period);
    const key = `${r.user_id}|${bucket}`;
    let entry = lines.get(key);
    if (!entry) {
      entry = {
        line: {
          userId: r.user_id,
          name: r.profiles?.name ?? "Unknown",
          bucket,
          workedHours: 0,
          overtimeHours: 0,
          lateArrivals: 0,
        },
        minutes: 0,
        overtimeMinutes: 0,
      };
      lines.set(key, entry);
    }
    entry.minutes += workedMinutes(r);

    if (r.clock_out && r.shifts) {
      const over =
        (new Date(r.clock_out).getTime() - new Date(r.shifts.planned_end).getTime()) / 60000;
      if (over > 0) entry.overtimeMinutes += over;
    }

    const lateKey = `${r.user_id}|${r.shift_id}`;
    if (r.shifts && r.shift_id && !lateCounted.has(lateKey)) {
      lateCounted.add(lateKey);
      const lateBy =
        (new Date(r.clock_in).getTime() - new Date(r.shifts.planned_start).getTime()) / 60000;
      if (lateBy > LATE_GRACE_MINUTES) entry.line.lateArrivals += 1;
    }
  }

  // Overtime is the time worked after the planned end of the shift
  return [...lines.values()].map(({ line, minutes, overtimeMinutes }) => {
    const hours = minutes / 60;
    return {
      ...line,
      workedHours: Math.round(hours * 100) / 100,
      overtimeHours: Math.round((overtimeMinutes / 60) * 100) / 100,
    };
  });
}

function toCsv(lines: SummaryLine[]): string {
  const header = "employee,period,worked_hours,overtime_hours,late_arrivals";
  const body = lines.map(
    (l) =>
      `"${l.name.replace(/"/g, '""')}",${l.bucket},${l.workedHours},${l.overtimeHours},${l.lateArrivals}`
  );
  return [header, ...body].join("\n");
}

export async function reportRoutes(app: FastifyInstance) {
  app.get(
    "/reports/summary",
    { preHandler: [requireAuth, requireStaff] },
    async (req, reply) => {
      const q = reportQuery.parse(req.query);
      const lines = await buildSummary(q);
      const totals = lines.reduce(
        (t, l) => ({
          workedHours: t.workedHours + l.workedHours,
          overtimeHours: t.overtimeHours + l.overtimeHours,
          lateArrivals: t.lateArrivals + l.lateArrivals,
        }),
        { workedHours: 0, overtimeHours: 0, lateArrivals: 0 }
      );
      return reply.send({ period: q.period, totals, lines });
    }
  );

  // Same report as CSV. A copy is stored in the private reports bucket.
  app.get(
    "/reports/export",
    { preHandler: [requireAuth, requireStaff] },
    async (req, reply) => {
      const q = reportQuery.parse(req.query);
      const csv = toCsv(await buildSummary(q));

      const path = `${new Date().toISOString().replace(/[:.]/g, "-")}-${q.period}.csv`;
      const { error } = await supabaseAdmin.storage
        .from("reports")
        .upload(path, csv, { contentType: "text/csv", upsert: false });
      if (error) req.log.warn({ msg: error.message }, "report copy not stored");

      return reply
        .header("Content-Type", "text/csv; charset=utf-8")
        .header("Content-Disposition", `attachment; filename="time-report-${q.period}.csv"`)
        .send(csv);
    }
  );
}