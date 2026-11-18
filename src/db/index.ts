import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

let cached: ReturnType<typeof create> | undefined;

function create(url: string) {
  // `prepare: false` keeps this compatible with pooled/serverless Postgres URLs.
  const client = postgres(url, { prepare: false, max: 1 });
  return { client, db: drizzle(client, { schema }) };
}

/** Lazy so `next build` never needs a database. Throws only when actually used. */
export function getDb() {
  if (!cached) {
    const url = process.env.DATABASE_URL;
    if (!url) throw new Error("DATABASE_URL is not set");
    cached = create(url);
  }
  return cached.db;
}

export { schema };
