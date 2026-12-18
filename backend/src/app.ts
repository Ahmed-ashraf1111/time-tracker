import Fastify from "fastify";
import cors from "@fastify/cors";
import helmet from "@fastify/helmet";
import rateLimit from "@fastify/rate-limit";
import { ZodError } from "zod";
import { authRoutes } from "./routes/auth.js";
import { shiftRoutes } from "./routes/shifts.js";
import { timeEntryRoutes } from "./routes/time-entries.js";
import { breakRoutes } from "./routes/breaks.js";
import { reportRoutes } from "./routes/reports.js";
import { profileRoutes } from "./routes/profile.js";
import { breakRuleRoutes } from "./routes/break-rules.js";

export async function buildApp() {
  const app = Fastify({ logger: { level: "info" } });

  await app.register(helmet);
  await app.register(cors, {
    origin: true,
    methods: ["GET", "POST", "PATCH", "OPTIONS"],
    allowedHeaders: ["Authorization", "Content-Type"],
    exposedHeaders: ["Content-Disposition"],
  });
  await app.register(rateLimit, { max: 200, timeWindow: "1 minute" });

  // One error format for the whole API: { statusCode, error, message }
  app.setErrorHandler((err, _req, reply) => {
    if (err instanceof ZodError) {
      const message = err.issues
        .map((i) => `${i.path.join(".") || "body"}: ${i.message}`)
        .join("; ");
      return reply
        .status(400)
        .send({ statusCode: 400, error: "Bad Request", message });
    }

    const statusCode =
      typeof (err as { statusCode?: number }).statusCode === "number"
        ? (err as { statusCode: number }).statusCode
        : 500;
    const error = statusCode >= 500 ? "Internal Server Error" : "Error";
    const message =
      statusCode >= 500 ? "Something went wrong" : (err as Error).message;

    if (statusCode >= 500) app.log.error(err);
    return reply.status(statusCode).send({ statusCode, error, message });
  });

  app.setNotFoundHandler((req, reply) => {
    reply.status(404).send({
      statusCode: 404,
      error: "Not Found",
      message: `Route ${req.method}:${req.url} not found`,
    });
  });

  app.get("/health", async () => ({ status: "ok" }));

  await app.register(authRoutes);
  await app.register(shiftRoutes);
  await app.register(timeEntryRoutes);
  await app.register(breakRoutes);
  await app.register(reportRoutes);
  await app.register(profileRoutes);
  await app.register(breakRuleRoutes);

  return app;
}