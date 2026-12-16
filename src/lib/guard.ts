// Request-level protections: rate limiting, CSRF origin checks, client IP.
import { headers } from "next/headers";
import { q } from "./db";

export async function clientIp(): Promise<string> {
  const h = await headers();
  return (
    h.get("x-forwarded-for")?.split(",")[0].trim() ||
    h.get("x-real-ip") ||
    "0.0.0.0"
  );
}

export async function userAgent(): Promise<string> {
  return (await headers()).get("user-agent")?.slice(0, 200) || "";
}

/**
 * Fixed-window counter in Postgres. No extra vendor, good enough at our scale.
 * Returns false when the caller has exhausted the window.
 */
export async function rateLimit(bucket: string, limit: number, windowSec: number): Promise<boolean> {
  try {
    const rows = await q<{ count: number }>(
      `insert into rate_limits (bucket, count, window_start) values ($1, 1, now())
       on conflict (bucket) do update set
         count = case when rate_limits.window_start < now() - ($2 || ' seconds')::interval then 1 else rate_limits.count + 1 end,
         window_start = case when rate_limits.window_start < now() - ($2 || ' seconds')::interval then now() else rate_limits.window_start end
       returning count`,
      [bucket, String(windowSec)]
    );
    return (rows[0]?.count ?? 1) <= limit;
  } catch (e) {
    console.error("[rateLimit]", (e as Error).message);
    return true; // never lock people out because the limiter itself failed
  }
}

/**
 * Resets a counter. Call it after a *successful* sign-in: the failure bucket is
 * incremented before the password is checked (so an attacker cannot probe for
 * free), which otherwise means five correct logins in fifteen minutes lock the
 * address just like five wrong ones.
 */
export async function clearRateLimit(bucket: string): Promise<void> {
  try {
    await q("delete from rate_limits where bucket = $1", [bucket]);
  } catch (e) {
    console.error("[clearRateLimit]", (e as Error).message);
  }
}

/** Blocks cross-site form posts. Our API is JSON-only and same-origin. */
export async function sameOrigin(): Promise<boolean> {
  const h = await headers();
  const origin = h.get("origin");
  if (!origin) return true; // same-origin fetches from the app may omit it
  const host = h.get("host");
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

export class HttpError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

export function fail(status: number, message: string): never {
  throw new Response(JSON.stringify({ error: message }), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

/** Every mutating API route calls this first. */
export async function guardMutation(bucket: string, limit = 30, windowSec = 60) {
  if (!(await sameOrigin())) fail(403, "bad origin");
  const ip = await clientIp();
  if (!(await rateLimit(`${bucket}:${ip}`, limit, windowSec))) fail(429, "too many requests");
  return ip;
}
