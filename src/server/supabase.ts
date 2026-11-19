import { createClient, type SupabaseClient } from "@supabase/supabase-js";

export const PHOTO_BUCKET = "event-photos";

const globalForSb = globalThis as unknown as { __mehfilSb?: SupabaseClient };

/**
 * Server-only client using the secret key, which bypasses every Supabase security rule.
 * Never import this from a Client Component, and never send the key to the browser.
 */
export function getSupabaseAdmin(): SupabaseClient {
  if (!globalForSb.__mehfilSb) {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.SUPABASE_SECRET_KEY;
    if (!url || !key) throw new Error("Supabase environment variables are not set");
    globalForSb.__mehfilSb = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  }
  return globalForSb.__mehfilSb;
}
