import { EventFullError } from "./members";
import { RateLimitError } from "./rate-limit";
import { ForbiddenError } from "./session";

/**
 * Expected, user-facing failures become a short message. Anything else is a real bug or outage:
 * rethrow it so it shows up in logs instead of being hidden behind a friendly message.
 */
export function friendlyError(err: unknown): string {
  if (err instanceof ForbiddenError || err instanceof EventFullError || err instanceof RateLimitError) {
    return err.message;
  }
  throw err;
}

export type Result<T = undefined> = ({ ok: true } & (T extends undefined ? object : { data: T })) | { ok: false; error: string };
