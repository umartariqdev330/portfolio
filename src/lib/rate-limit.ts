/*
 * Best-effort, per-instance rate limiting for the API routes.
 * In-memory, so it resets when a serverless instance recycles — enough to stop casual abuse.
 * For a hard guarantee, swap the Map for a shared store (e.g. Upstash Redis) behind the same function.
 */
const buckets = new Map<string, number[]>();

export function isRateLimited(key: string, limit: number, windowMs: number) {
  const now = Date.now();
  const recent = (buckets.get(key) ?? []).filter((time) => now - time < windowMs);
  recent.push(now);
  buckets.set(key, recent);
  if (buckets.size > 5000) buckets.clear();
  return recent.length > limit;
}

export function clientIp(request: Request) {
  return request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
}

/** Only this site's own pages may call the API routes. */
export function isCrossOrigin(request: Request) {
  const origin = request.headers.get("origin");
  if (!origin) return false;
  try {
    return new URL(origin).host !== request.headers.get("host");
  } catch {
    return true;
  }
}

export function jsonError(message: string, status: number) {
  return Response.json({ error: message }, { status });
}
