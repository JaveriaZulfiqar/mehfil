import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

function create(url: string) {
  const client = postgres(url, {
    // Required for pooled/serverless Postgres URLs (transaction mode has no prepared statements).
    prepare: false,
    // A small pool, not a single connection: if one socket is silently dropped by a NAT or the
    // pooler, queries on the other connections keep working instead of all queueing behind it.
    max: 3,
    // Idle sockets get silently dropped, so close them ourselves quickly; the next query then
    // opens a fresh connection instead of hanging on a dead one until the OS gives up (~1 min).
    idle_timeout: 5,
    max_lifetime: 60 * 5,
    connect_timeout: 10,
    // Skips the extra type-lookup query on connect (we use no array columns); recommended for poolers.
    fetch_types: false,
  });
  return drizzle(client, { schema });
}

type Db = ReturnType<typeof create>;

// Keep one client per server process, including across dev hot reloads.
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
