import { headers } from "next/headers";

// Fixed-window limiter kept in memory. Good for one local/single-server process; move to Redis
// (e.g. Upstash) before running more than one server instance.
const hits = new Map<string, { count: number; reset: number }>();

export function limited(key: string, max: number, windowMs: number) {
  const now = Date.now();
  const h = hits.get(key);
  if (!h || h.reset < now) {
    hits.set(key, { count: 1, reset: now + windowMs });
    if (hits.size > 10_000) for (const [k, v] of hits) if (v.reset < now) hits.delete(k);
    return false;
  }
  h.count++;
  return h.count > max;
}

export async function clientIp() {
  const h = await headers();
  return h.get("x-forwarded-for")?.split(",")[0].trim() || h.get("x-real-ip") || "local";
}
