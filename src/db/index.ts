import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema";

/**
 * Why node-postgres and not postgres.js: with the Supabase pooler, postgres.js 4.x stopped dispatching queued
 * queries once more queries were waiting than the pool had connections (12 concurrent requests on a pool of 3
 * hung forever). node-postgres queues correctly.
 */
function create(url: string) {
  const local = /@(localhost|127\.0\.0\.1|\[::1\])[:/]/.test(url);
  const pool = new Pool({
    connectionString: url,
    // Supabase's pooler presents a certificate signed by Supabase's own CA, which Node does not trust by default.
    // The connection is still encrypted. Local development databases are left alone.
    ssl: local ? undefined : { rejectUnauthorized: false },
    // A small pool: one serverless instance should not hog the pooler's connections.
    max: 5,
    // Drop idle sockets quickly so a frozen or NAT-dropped one is never reused.
    idleTimeoutMillis: 10_000,
    connectionTimeoutMillis: 10_000,
    // Fail a stuck query instead of hanging the page for a minute.
    query_timeout: 20_000,
    keepAlive: true,
  });
  // An error on an idle client (for example the pooler restarting) must not crash the process.
  pool.on("error", (err) => console.error("database pool error:", err.message));
  return drizzle(pool, { schema });
}

type Db = ReturnType<typeof create>;

// Keep one pool per server process, including across dev hot reloads.
const globalForDb = globalThis as unknown as { __mehfilDb?: Db };

/** Lazy so `next build` never needs a database. Throws only when actually used. */
export function getDb(): Db {
  if (!globalForDb.__mehfilDb) {
    const url = process.env.DATABASE_URL;
    if (!url) throw new Error("DATABASE_URL is not set");
    globalForDb.__mehfilDb = create(url);
  }
  return globalForDb.__mehfilDb;
}

export { schema };
