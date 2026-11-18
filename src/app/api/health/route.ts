import { sql } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getDb } from "@/db";

/** Liveness plus an optional database check: GET /api/health?db=1 */
export async function GET(request: Request) {
  const checkDb = new URL(request.url).searchParams.get("db") === "1";
  if (!checkDb) return NextResponse.json({ status: "ok", app: "mehfil" });

  try {
    await getDb().execute(sql`select 1`);
    return NextResponse.json({ status: "ok", app: "mehfil", db: "up" });
  } catch {
    // Do not leak connection details.
    return NextResponse.json({ status: "degraded", app: "mehfil", db: "down" }, { status: 503 });
  }
}
