import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { requireAuth } from "../auth.js";
import { supabaseAdmin } from "../supabase.js";

const idParams = z.object({ id: z.string().uuid() });

const breakColumns = "id, time_entry_id, start_at, end_at";

export async function breakRoutes(app: FastifyInstance) {
  // Start a break on the open entry. The entry must belong to the caller and be open.
  app.post(
    "/time-entries/:id/breaks",
    { preHandler: requireAuth },
    async (req, reply) => {
      const { id } = idParams.parse(req.params);
      const user = req.user!;

      const { data: entry } = await supabaseAdmin
        .from("time_entries")
        .select("id")
        .eq("id", id)
        .eq("user_id", user.id)
        .is("clock_out", null)
        .maybeSingle();

      if (!entry) {
        return reply.status(404).send({
          statusCode: 404,
          error: "Not Found",
          message: "Open time entry not found",
        });
      }

      const { data, error } = await supabaseAdmin
        .from("breaks")
        .insert({ time_entry_id: id })
        .select(breakColumns)
        .single();

      if (error) {
        // unique index one_open_break_per_entry
        const running = error.code === "23505";
        return reply.status(running ? 409 : 400).send({
          statusCode: running ? 409 : 400,
          error: running ? "Conflict" : "Bad Request",
          message: running ? "A break is already running" : "Could not start break",
        });
      }
      return reply.status(201).send(data);
    }
  );

  // End a running break. The break must belong to the caller's entry.
  app.patch("/breaks/:id/end", { preHandler: requireAuth }, async (req, reply) => {
    const { id } = idParams.parse(req.params);
    const user = req.user!;

    const { data: found } = await supabaseAdmin
      .from("breaks")
      .select("id, end_at, time_entries!inner(user_id)")
      .eq("id", id)
      .eq("time_entries.user_id", user.id)
      .maybeSingle();

    if (!found) {
      return reply.status(404).send({
        statusCode: 404,
        error: "Not Found",
        message: "Break not found",
      });
    }
    if (found.end_at) {
      return reply.status(409).send({
        statusCode: 409,
        error: "Conflict",
        message: "Break already ended",
      });
    }

    const { data, error } = await supabaseAdmin
      .from("breaks")
      .update({ end_at: new Date().toISOString() })
      .eq("id", id)
      .select(breakColumns)
      .single();

    if (error || !data) {
      return reply.status(400).send({
        statusCode: 400,
        error: "Bad Request",
        message: "Could not end break",
      });
    }
    return reply.send(data);
  });
}