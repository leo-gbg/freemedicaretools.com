const hits = new Map<string, number[]>();

/** Drop a key once nothing newer than this remains. Matches the longest send window. */
const STALE_MS = 60 * 60 * 1000;
const MAX_KEYS = 2000;

/** Returns true when the call is within the limit and records it. */
export function takeRateLimit(key: string, now: number, limit: number, windowMs: number): boolean {
  const fresh = (hits.get(key) ?? []).filter((stamp) => now - stamp < windowMs);
  if (fresh.length >= limit) {
    hits.set(key, fresh);
    return false;
  }
  fresh.push(now);
  hits.set(key, fresh);
  if (hits.size > MAX_KEYS) pruneRateLimits(now, STALE_MS);
  return true;
}

/** Remove keys whose newest stamp is older than maxAgeMs. Returns how many were removed. */
export function pruneRateLimits(now: number, maxAgeMs: number): number {
  let removed = 0;
  for (const [key, stamps] of hits) {
    const newest = stamps.length === 0 ? 0 : stamps[stamps.length - 1];
    if (stamps.length === 0 || now - newest >= maxAgeMs) {
      hits.delete(key);
      removed += 1;
    }
  }
  if (hits.size > MAX_KEYS) {
    const oldest = [...hits.entries()].sort((a, b) => (a[1].at(-1) ?? 0) - (b[1].at(-1) ?? 0));
    const extra = hits.size - MAX_KEYS;
    for (let index = 0; index < extra; index += 1) {
      hits.delete(oldest[index][0]);
      removed += 1;
    }
  }
  return removed;
}

export function resetRateLimits(): void {
  hits.clear();
}
