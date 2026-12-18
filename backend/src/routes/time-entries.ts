import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { requireAuth, requireStaff } from "../auth.js";
import { supabaseAdmin, supabaseForUser } from "../supabase.js";

const columns =
  "id, user_id, shift_id, clock_in, clock_out, status, corrected_by, correction_note, approved_by, approved_at";

const idParams = z.object({ id: z.string().uuid() });

const myQuery = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(20),
});

const listQuery = myQuery.extend({
  userId: z.string().uuid().optional(),
  from: z.string().datetime({ offset: true }).optional(),
  to: z.string().datetime({ offset: true }).optional(),
  status: z.enum(["pending", "approved", "corrected"]).optional(),
});

const correctBody = z
  .object({
    clockIn: z.string().datetime({ offset: true }).optional(),
    clockOut: z.string().datetime({ offset: true }).optional(),
    note: z.string().trim().min(3).max(500),
  })
  .refine((b) => b.clockIn || b.clockOut, {
    message: "Send clockIn or clockOut to correct",
  });

interface Rule {
  min_work_minutes: number;
  required_break_minutes: number;
}

// Minutes of break the employee still owes for the worked time, based on break_rules
export function breakShortfall(
  workedMinutes: number,
  takenMinutes: number,
  rules: Rule[]
): number {
  const applicable = rules
    .filter((r) => workedMinutes >= r.min_work_minutes)
    .sort((a, b) => b.required_break_minutes - a.required_break_minutes)[0];
  if (!applicable) return 0;
  return Math.max(0, applicable.required_break_minutes - takenMinutes);
}

export async function timeEntryRoutes(app: FastifyInstance) {
  // Clock in: server timestamp, linked to the shift that covers now (or starts today)
  app.post(
    "/time-entries/clock-in",
    { preHandler: requireAuth },
    async (req, reply) => {
      const user = req.user!;

      const now = new Date();
      const windowMs = 12 * 60 * 60 * 1000;
      const windowStart = new Date(now.getTime() - windowMs);
      const windowEnd = new Date(now.getTime() + windowMs);

      const { data: shifts } = await supabaseAdmin
        .from("shifts")
        .select("id, planned_start, planned_end")
        .eq("user_id", user.id)
        .eq("status", "scheduled")
        .gte("planned_end", windowStart.toISOString())
        .lte("planned_start", windowEnd.toISOString());

      // pick the shift whose start is closest to the clock-in time
      const nearest = (shifts ?? []).sort(
        (a, b) =>
          Math.abs(new Date(a.planned_start).getTime() - now.getTime()) -
          Math.abs(new Date(b.planned_start).getTime() - now.getTime())
      )[0];
      const shiftId = nearest ? nearest.id : null;

      const { data, error } = await supabaseAdmin
        .from("time_entries")
        .insert({ user_id: user.id, shift_id: shiftId, clock_in: now.toISOString() })
        .select(columns)
        .single();

      if (error) {
        // unique index one_open_entry_per_user
        const open = error.code === "23505";
        if (!open) req.log.error({ code: error.code, msg: error.message, details: error.details, hint: error.hint }, "clock-in insert failed");
        return reply.status(open ? 409 : 400).send({
          statusCode: open ? 409 : 400,
          error: open ? "Conflict" : "Bad Request",
          message: open ? "You are already clocked in" : "Could not clock in",
        });
      }
      return reply.status(201).send(data);
    }
  );

  // Clock out: closes the open entry, ends a running break, applies break rules
  app.post(
    "/time-entries/clock-out",
    { preHandler: requireAuth },
    async (req, reply) => {
      const user = req.user!;
      const now = new Date().toISOString();

      const { data: open } = await supabaseAdmin
        .from("time_entries")
        .select("id, clock_in")
        .eq("user_id", user.id)
        .is("clock_out", null)
        .maybeSingle();

      if (!open) {
        return reply.status(409).send({
          statusCode: 409,
          error: "Conflict",
          message: "You are not clocked in",
        });
      }

      // end a running break so no break stays open on a closed entry
      await supabaseAdmin
        .from("breaks")
        .update({ end_at: now })
        .eq("time_entry_id", open.id)
        .is("end_at", null);

      const { data: entry, error } = await supabaseAdmin
        .from("time_entries")
        .update({ clock_out: now })
        .eq("id", open.id)
        .select(columns)
        .single();

      if (error || !entry) {
        return reply.status(400).send({
          statusCode: 400,
          error: "Bad Request",
          message: "Could not clock out",
        });
      }

      const { data: breaks } = await supabaseAdmin
        .from("breaks")
        .select("start_at, end_at")
        .eq("time_entry_id", open.id);
      const { data: rules } = await supabaseAdmin
        .from("break_rules")
        .select("min_work_minutes, required_break_minutes");

      const takenMinutes = Math.round(
        (breaks ?? []).reduce(
          (sum, b) =>
            sum + (new Date(b.end_at!).getTime() - new Date(b.start_at).getTime()),
          0
        ) / 60000
      );
      const presenceMinutes = Math.round(
        (new Date(now).getTime() - new Date(open.clock_in).getTime()) / 60000
      );
      const workedMinutes = Math.max(0, presenceMinutes - takenMinutes);
      const owed = breakShortfall(presenceMinutes, takenMinutes, rules ?? []);

      return reply.send({
        ...entry,
        workedMinutes,
        breakMinutes: takenMinutes,
        breakWarning:
          owed > 0 ? `Break rule not met: ${owed} more minute(s) of break required` : null,
      });
    }
  );

  // The open entry (if any) with its breaks, used by the clock screen
  app.get(
    "/time-entries/current",
    { preHandler: requireAuth },
    async (req, reply) => {
      const user = req.user!;
      const { data, error } = await supabaseForUser(user.token)
        .from("time_entries")
        .select(`${columns}, breaks(id, start_at, end_at), shifts(planned_start, planned_end, location)`)
        .eq("user_id", user.id)
        .is("clock_out", null)
        .maybeSingle();
      if (error) throw error;
      return reply.send(data);
    }
  );

  // My entries, paginated
  app.get("/time-entries/my", { preHandler: requireAuth }, async (req, reply) => {
    const user = req.user!;
    const q = myQuery.parse(req.query);
    const from = (q.page - 1) * q.pageSize;

    const { data, error, count } = await supabaseForUser(user.token)
      .from("time_entries")
      .select(`${columns}, breaks(id, start_at, end_at)`, { count: "exact" })
      .eq("user_id", user.id)
      .order("clock_in", { ascending: false })
      .range(from, from + q.pageSize - 1);
    if (error) throw error;

    return reply.send({ page: q.page, pageSize: q.pageSize, total: count ?? 0, items: data });
  });

  // All entries with filters (admin or manager)
  app.get(
    "/time-entries",
    { preHandler: [requireAuth, requireStaff] },
    async (req, reply) => {
      const q = listQuery.parse(req.query);
      const from = (q.page - 1) * q.pageSize;

      let query = supabaseForUser(req.user!.token)
        .from("time_entries")
        .select(`${columns}, profiles!time_entries_user_id_fkey(name), breaks(id, start_at, end_at)`, { count: "exact" })
        .order("clock_in", { ascending: false })
        .range(from, from + q.pageSize - 1);
      if (q.userId) query = query.eq("user_id", q.userId);
      if (q.status) query = query.eq("status", q.status);
      if (q.from) query = query.gte("clock_in", q.from);
      if (q.to) query = query.lte("clock_in", q.to);

      const { data, error, count } = await query;
      if (error) throw error;
      return reply.send({ page: q.page, pageSize: q.pageSize, total: count ?? 0, items: data });
    }
  );

  // Correct times with a mandatory note (admin or manager)
  app.patch(
    "/time-entries/:id",
    { preHandler: [requireAuth, requireStaff] },
    async (req, reply) => {
      const { id } = idParams.parse(req.params);
      const body = correctBody.parse(req.body);

      const patch: Record<string, string | null> = {
        status: "corrected",
        corrected_by: req.user!.id,
        correction_note: body.note,
        approved_by: null,
        approved_at: null,
      };
      if (body.clockIn) patch.clock_in = body.clockIn;
      if (body.clockOut) patch.clock_out = body.clockOut;

      const { data, error } = await supabaseAdmin
        .from("time_entries")
        .update(patch)
        .eq("id", id)
        .select(columns)
        .maybeSingle();

      if (error) {
        return reply.status(400).send({
          statusCode: 400,
          error: "Bad Request",
          message: "Could not correct entry (check that clockOut is after clockIn)",
        });
      }
      if (!data) {
        return reply.status(404).send({
          statusCode: 404,
          error: "Not Found",
          message: "Time entry not found",
        });
      }
      return reply.send(data);
    }
  );

  // Approve an entry (admin or manager)
  app.patch(
    "/time-entries/:id/approve",
    { preHandler: [requireAuth, requireStaff] },
    async (req, reply) => {
      const { id } = idParams.parse(req.params);

      const { data, error } = await supabaseAdmin
        .from("time_entries")
        .update({
          status: "approved",
          approved_by: req.user!.id,
          approved_at: new Date().toISOString(),
        })
        .eq("id", id)
        .not("clock_out", "is", null)
        .select(columns)
        .maybeSingle();

      if (error || !data) {
        return reply.status(404).send({
          statusCode: 404,
          error: "Not Found",
          message: "Closed time entry not found",
        });
      }
      return reply.send(data);
    }
  );
}