import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { requireAuth, requireStaff } from "../auth.js";
import { supabaseAdmin, supabaseForUser } from "../supabase.js";

const rangeQuery = z.object({
  from: z.string().datetime({ offset: true }).optional(),
  to: z.string().datetime({ offset: true }).optional(),
});

const listQuery = rangeQuery.extend({
  userId: z.string().uuid().optional(),
});

const createBody = z
  .object({
    userId: z.string().uuid(),
    plannedStart: z.string().datetime({ offset: true }),
    plannedEnd: z.string().datetime({ offset: true }),
    location: z.string().trim().min(1).max(120).default("Main office"),
  })
  .refine((b) => new Date(b.plannedEnd) > new Date(b.plannedStart), {
    message: "plannedEnd must be after plannedStart",
    path: ["plannedEnd"],
  });

const updateBody = z
  .object({
    plannedStart: z.string().datetime({ offset: true }).optional(),
    plannedEnd: z.string().datetime({ offset: true }).optional(),
    location: z.string().trim().min(1).max(120).optional(),
    status: z.enum(["scheduled", "cancelled"]).optional(),
  })
  .refine((b) => Object.keys(b).length > 0, {
    message: "Send at least one field to update",
  });

const idParams = z.object({ id: z.string().uuid() });

const columns = "id, user_id, planned_start, planned_end, location, status";

export async function shiftRoutes(app: FastifyInstance) {
  // Shifts of the signed-in employee, optional date range
  app.get("/shifts/my", { preHandler: requireAuth }, async (req, reply) => {
    const user = req.user!;
    const q = rangeQuery.parse(req.query);

    let query = supabaseForUser(user.token)
      .from("shifts")
      .select(columns)
      .eq("user_id", user.id)
      .neq("status", "cancelled")
      .order("planned_start", { ascending: true });
    if (q.from) query = query.gte("planned_start", q.from);
    if (q.to) query = query.lte("planned_start", q.to);

    const { data, error } = await query;
    if (error) throw error;
    return reply.send(data);
  });

  // All shifts, filter by employee and range (admin or manager)
  app.get(
    "/shifts",
    { preHandler: [requireAuth, requireStaff] },
    async (req, reply) => {
      const q = listQuery.parse(req.query);

      let query = supabaseForUser(req.user!.token)
        .from("shifts")
        .select(`${columns}, profiles(name)`)
        .order("planned_start", { ascending: true });
      if (q.userId) query = query.eq("user_id", q.userId);
      if (q.from) query = query.gte("planned_start", q.from);
      if (q.to) query = query.lte("planned_start", q.to);

      const { data, error } = await query;
      if (error) throw error;
      return reply.send(data);
    }
  );

  app.post(
    "/shifts",
    { preHandler: [requireAuth, requireStaff] },
    async (req, reply) => {
      const body = createBody.parse(req.body);

      const { data, error } = await supabaseAdmin
        .from("shifts")
        .insert({
          user_id: body.userId,
          planned_start: body.plannedStart,
          planned_end: body.plannedEnd,
          location: body.location,
        })
        .select(columns)
        .single();

      if (error) {
        return reply.status(400).send({
          statusCode: 400,
          error: "Bad Request",
          message: "Could not create shift",
        });
      }
      return reply.status(201).send(data);
    }
  );

  // Update or cancel (status: cancelled)
  app.patch(
    "/shifts/:id",
    { preHandler: [requireAuth, requireStaff] },
    async (req, reply) => {
      const { id } = idParams.parse(req.params);
      const body = updateBody.parse(req.body);

      const patch: Record<string, string> = {};
      if (body.plannedStart) patch.planned_start = body.plannedStart;
      if (body.plannedEnd) patch.planned_end = body.plannedEnd;
      if (body.location) patch.location = body.location;
      if (body.status) patch.status = body.status;

      const { data, error } = await supabaseAdmin
        .from("shifts")
        .update(patch)
        .eq("id", id)
        .select(columns)
        .maybeSingle();

      if (error) {
        return reply.status(400).send({
          statusCode: 400,
          error: "Bad Request",
          message: "Could not update shift",
        });
      }
      if (!data) {
        return reply.status(404).send({
          statusCode: 404,
          error: "Not Found",
          message: "Shift not found",
        });
      }
      return reply.send(data);
    }
  );
}