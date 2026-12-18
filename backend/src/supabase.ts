import { createClient } from "@supabase/supabase-js";
import { env } from "./env.js";

// Admin client: uses the secret key, bypasses RLS. Server side only.
export const supabaseAdmin = createClient(
  env.SUPABASE_URL,
  env.SUPABASE_SECRET_KEY,
  { auth: { persistSession: false, autoRefreshToken: false } }
);

// Client scoped to one user, built from the JWT sent by the app.
// Queries made with it go through RLS as that user.
export function supabaseForUser(accessToken: string) {
  return createClient(env.SUPABASE_URL, env.SUPABASE_PUBLISHABLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { headers: { Authorization: `Bearer ${accessToken}` } },
  });
}


// Client used only to verify bearer tokens. Kept separate so the admin
// client never picks up a user session.
export const supabaseAuth = createClient(
  env.SUPABASE_URL,
  env.SUPABASE_PUBLISHABLE_KEY,
  { auth: { persistSession: false, autoRefreshToken: false } }
);