import type { FastifyInstance } from "fastify";
import { requireAuth } from "../auth.js";
import { supabaseAdmin } from "../supabase.js";

export async function breakRuleRoutes(app: FastifyInstance) {
  // Break rules (e.g. 30 minutes after 6 hours), used by the app to show warnings
  app.get("/break-rules", { preHandler: requireAuth }, async (_req, reply) => {
    const { data, error } = await supabaseAdmin
      .from("break_rules")
      .select("min_work_minutes, required_break_minutes")
      .order("min_work_minutes", { ascending: true });

    if (error) {
      return reply.status(400).send({
        statusCode: 400,
        error: "Bad Request",
        message: "Could not load break rules",
      });
    }

    return (data ?? []).map((r) => ({
      minWorkMinutes: r.min_work_minutes,
      requiredBreakMinutes: r.required_break_minutes,
    }));
  });
}