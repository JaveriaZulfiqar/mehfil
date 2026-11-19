import { createHash } from "node:crypto";
import { sql } from "drizzle-orm";
import { headers } from "next/headers";
import { getDb } from "@/db";

export class RateLimitError extends Error {
  constructor(message = "Too many requests. Please wait a bit and try again.") {
    super(message);
  }
}

/**
 * Fixed-window counter stored in Postgres. Returns the new count for `key` in the current window.
 * One atomic upsert, so concurrent requests cannot both slip under the limit.
 */
export async function hit(key: string, windowSeconds: number): Promise<number> {
  const result = await getDb().execute<{ count: number }>(sql`
    insert into rate_limits (key, window_start, count)
    values (${key}, now(), 1)
    on conflict (key) do update set
      window_start = case when rate_limits.window_start < now() - make_interval(secs => ${windowSeconds})
                          then now() else rate_limits.window_start end,
      count = case when rate_limits.window_start < now() - make_interval(secs => ${windowSeconds})
                   then 1 else rate_limits.count + 1 end
    returning count
  `);
  return Number(result.rows[0]?.count ?? 1);
}

/** Throws RateLimitError once `key` has been used more than `limit` times in the window. */
export async function enforce(key: string, limit: number, windowSeconds: number): Promise<void> {
  if ((await hit(key, windowSeconds)) > limit) throw new RateLimitError();
}

/** Stable, non-reversible id for the caller's network address (we never store raw IPs). */
export async function callerKey(): Promise<string> {
  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "unknown";
  const salt = process.env.SUPABASE_DB_PASSWORD ?? "mehfil";
  return createHash("sha256").update(`${salt}:${ip}`).digest("hex").slice(0, 16);
}
