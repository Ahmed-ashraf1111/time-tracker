import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { requireAuth } from "../auth.js";
import { supabaseAdmin, supabaseForUser } from "../supabase.js";

const registerBody = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.string().trim().email(),
  password: z.string().min(8).max(72),
});

const loginBody = z.object({
  email: z.string().trim().email(),
  password: z.string().min(1),
});

const forgotBody = z.object({
  email: z.string().trim().email(),
});

export async function authRoutes(app: FastifyInstance) {
  // Create the account. The database trigger creates the profile row.
  app.post("/auth/register", async (req, reply) => {
    const body = registerBody.parse(req.body);

    const { data, error } = await supabaseAdmin.auth.admin.createUser({
      email: body.email,
      password: body.password,
      email_confirm: true,
      user_metadata: { name: body.name },
    });

    if (error || !data.user) {
      const exists = error?.message.toLowerCase().includes("already");
      return reply.status(exists ? 409 : 400).send({
        statusCode: exists ? 409 : 400,
        error: exists ? "Conflict" : "Bad Request",
        message: exists ? "Email is already registered" : "Could not create account",
      });
    }

    return reply.status(201).send({
      id: data.user.id,
      email: data.user.email,
      name: body.name,
    });
  });

  // Login returns the session; the access token carries the user_role claim.
  app.post("/auth/login", { config: { rateLimit: { max: 10, timeWindow: "1 minute" } } }, async (req, reply) => {
    const body = loginBody.parse(req.body);

    const { data, error } = await supabaseAdmin.auth.signInWithPassword({
      email: body.email,
      password: body.password,
    });

    if (error || !data.session) {
      return reply.status(401).send({
        statusCode: 401,
        error: "Unauthorized",
        message: "Invalid email or password",
      });
    }

    return {
      accessToken: data.session.access_token,
      refreshToken: data.session.refresh_token,
      expiresAt: data.session.expires_at,
    };
  });

  // Always answers the same way so it does not reveal which emails exist.
  app.post("/auth/forgot-password", { config: { rateLimit: { max: 5, timeWindow: "1 minute" } } }, async (req) => {
    const body = forgotBody.parse(req.body);
    await supabaseAdmin.auth.resetPasswordForEmail(body.email);
    return { message: "If the email exists, a reset link has been sent" };
  });

  // Current profile, read through RLS as the signed-in user.
  app.get("/auth/me", { preHandler: requireAuth }, async (req, reply) => {
    const user = req.user!;
    const { data, error } = await supabaseForUser(user.token)
      .from("profiles")
      .select("id, name, role, weekly_target_hours, avatar_url")
      .eq("id", user.id)
      .single();

    if (error || !data) {
      return reply.status(404).send({
        statusCode: 404,
        error: "Not Found",
        message: "Profile not found",
      });
    }

    return { ...data, email: user.email };
  });
}