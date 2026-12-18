import type { FastifyInstance } from "fastify";
import multipart from "@fastify/multipart";
import { requireAuth } from "../auth.js";
import { supabaseAdmin } from "../supabase.js";

const MAX_BYTES = 2 * 1024 * 1024;
const EXTENSIONS: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

// Signed URL for a stored avatar path, valid for one hour
async function signAvatar(path: string | null) {
  if (!path) return null;
  const { data } = await supabaseAdmin.storage
    .from("avatars")
    .createSignedUrl(path, 60 * 60);
  return data?.signedUrl ?? null;
}

export async function profileRoutes(app: FastifyInstance) {
  await app.register(multipart, { limits: { fileSize: MAX_BYTES, files: 1 } });

  // Upload or replace the avatar of the current user
  app.post(
    "/profile/avatar",
    { preHandler: requireAuth },
    async (req, reply) => {
      const user = req.user!;
      const file = await req.file();

      if (!file) {
        return reply.status(400).send({
          statusCode: 400,
          error: "Bad Request",
          message: "No file uploaded",
        });
      }

      const ext = EXTENSIONS[file.mimetype];
      if (!ext) {
        return reply.status(400).send({
          statusCode: 400,
          error: "Bad Request",
          message: "Only JPEG, PNG or WebP images are allowed",
        });
      }

      const buffer = await file.toBuffer();
      if (file.file.truncated) {
        return reply.status(413).send({
          statusCode: 413,
          error: "Payload Too Large",
          message: "Image must be 2 MB or smaller",
        });
      }

      const path = `${user.id}/avatar-${Date.now()}.${ext}`;
      const { error: uploadError } = await supabaseAdmin.storage
        .from("avatars")
        .upload(path, buffer, { contentType: file.mimetype });

      if (uploadError) {
        req.log.error({ msg: uploadError.message }, "avatar upload failed");
        return reply.status(400).send({
          statusCode: 400,
          error: "Bad Request",
          message: "Could not upload the image",
        });
      }

      // remove the previous avatar file, if any
      const { data: old } = await supabaseAdmin
        .from("profiles")
        .select("avatar_url")
        .eq("id", user.id)
        .single();

      const { error: updateError } = await supabaseAdmin
        .from("profiles")
        .update({ avatar_url: path })
        .eq("id", user.id);

      if (updateError) {
        req.log.error({ msg: updateError.message }, "avatar update failed");
        return reply.status(400).send({
          statusCode: 400,
          error: "Bad Request",
          message: "Could not save the avatar",
        });
      }

      if (old?.avatar_url) {
        await supabaseAdmin.storage.from("avatars").remove([old.avatar_url]);
      }

      return reply.status(201).send({ avatarUrl: await signAvatar(path) });
    }
  );

  // Profile of the current user with a signed avatar URL
  app.get("/profile", { preHandler: requireAuth }, async (req, reply) => {
    const user = req.user!;
    const { data, error } = await supabaseAdmin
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

    return {
      id: data.id,
      name: data.name,
      role: data.role,
      weeklyTargetHours: data.weekly_target_hours,
      avatarUrl: await signAvatar(data.avatar_url),
    };
  });
}