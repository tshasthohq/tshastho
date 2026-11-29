// Best-effort per-IP limiter for public blood endpoints.
// Memory is per server instance, so on serverless hosting this slows scrapers
// down but is not a hard guarantee. Use a shared store (e.g. Redis) for that.
const buckets = new Map<string, { count: number; reset: number }>();

export function clientIp(req: Request): string | null {
  return (
    req.headers.get("x-nf-client-connection-ip") ||
    req.headers.get("x-forwarded-for")?.split(",")[0].trim() ||
    null
  );
}

export function limitByIp(req: Request, name: string, max: number, windowMs: number) {
  const ip = clientIp(req);
  if (!ip) return { ok: true, retryAfter: 0 }; // unknown caller: never block everyone together
  const now = Date.now();
  if (buckets.size > 5000) for (const [k, v] of buckets) if (v.reset <= now) buckets.delete(k);
  const key = `${name}:${ip}`;
  let b = buckets.get(key);
  if (!b || b.reset <= now) { b = { count: 0, reset: now + windowMs }; buckets.set(key, b); }
  b.count++;
  return { ok: b.count <= max, retryAfter: Math.max(1, Math.ceil((b.reset - now) / 1000)) };
}
