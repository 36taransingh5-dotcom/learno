/**
 * Small in-memory limiter for code entry, so nobody can try thousands of codes quickly.
 * Keys are kept in memory only (never stored or logged) and forgotten after the window.
 * On a multi-instance host this is per instance: add a platform rate-limit rule as well
 * (for example a Vercel Firewall rule on POST /start).
 */
export function createLimiter(max: number, windowMs: number) {
  const hits = new Map<string, { count: number; resetAt: number }>();
  return {
    /** True if this key may try again now. */
    allowed(key: string, now = Date.now()): boolean {
      const h = hits.get(key);
      return !h || h.resetAt <= now || h.count < max;
    },
    fail(key: string, now = Date.now()) {
      if (hits.size > 10_000) for (const [k, v] of hits) if (v.resetAt <= now) hits.delete(k);
      const h = hits.get(key);
      if (!h || h.resetAt <= now) hits.set(key, { count: 1, resetAt: now + windowMs });
      else h.count++;
    },
  };
}
