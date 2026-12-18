import type { FastifyReply, FastifyRequest } from "fastify";
import { supabaseAdmin } from "./supabase.js";

export type Role = "employee" | "manager" | "admin";

export interface AuthUser {
  id: string;
  email: string;
  role: Role;
  token: string;
}

declare module "fastify" {
  interface FastifyRequest {
    user?: AuthUser;
  }
}

// Reads the role claim that the access token hook puts in the JWT payload
function roleFromToken(token: string): Role {
  try {
    const payload = JSON.parse(
      Buffer.from(token.split(".")[1] ?? "", "base64url").toString("utf8")
    ) as { user_role?: string };
    if (payload.user_role === "admin" || payload.user_role === "manager") {
      return payload.user_role;
    }
  } catch {
    // malformed payload falls back to the lowest role
  }
  return "employee";
}

function unauthorized(reply: FastifyReply, message: string) {
  return reply
    .status(401)
    .send({ statusCode: 401, error: "Unauthorized", message });
}

// Verifies the bearer token with Supabase and attaches the user to the request
export async function requireAuth(req: FastifyRequest, reply: FastifyReply) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith("Bearer ")) {
    return unauthorized(reply, "Missing bearer token");
  }

  const token = header.slice(7);
  const { data, error } = await supabaseAdmin.auth.getUser(token);
  if (error || !data.user) {
    return unauthorized(reply, "Invalid or expired token");
  }

  req.user = {
    id: data.user.id,
    email: data.user.email ?? "",
    role: roleFromToken(token),
    token,
  };
}

// Admin and manager only. Run it after requireAuth.
export async function requireStaff(req: FastifyRequest, reply: FastifyReply) {
  if (!req.user || req.user.role === "employee") {
    return reply.status(403).send({
      statusCode: 403,
      error: "Forbidden",
      message: "Admin or manager access required",
    });
  }
}