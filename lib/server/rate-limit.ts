type Bucket = { hits: number[]; blockedUntil: number };

const MAX_KEYS = 5000;

export class RateLimiter {
  private buckets = new Map<string, Bucket>();

  constructor(private limit: number, private windowMs: number, private blockMs = 0) {}

  check(key: string): { allowed: boolean; retryAfter: number } {
    const now = Date.now();
    const bucket = this.buckets.get(key) ?? { hits: [], blockedUntil: 0 };
    if (bucket.blockedUntil > now) {
      return { allowed: false, retryAfter: Math.ceil((bucket.blockedUntil - now) / 1000) };
    }
    bucket.hits = bucket.hits.filter((t) => now - t < this.windowMs);
    if (bucket.hits.length >= this.limit) {
      if (this.blockMs > 0) bucket.blockedUntil = now + this.blockMs;
      this.store(key, bucket);
      const wait = this.blockMs > 0 ? this.blockMs : this.windowMs - (now - bucket.hits[0]);
      return { allowed: false, retryAfter: Math.ceil(wait / 1000) };
    }
    bucket.hits.push(now);
    this.store(key, bucket);
    return { allowed: true, retryAfter: 0 };
  }

  peekBlocked(key: string): number {
    const bucket = this.buckets.get(key);
    const now = Date.now();
    if (!bucket || bucket.blockedUntil <= now) return 0;
    return Math.ceil((bucket.blockedUntil - now) / 1000);
  }

  private store(key: string, bucket: Bucket) {
    this.buckets.delete(key);
    this.buckets.set(key, bucket);
    if (this.buckets.size > MAX_KEYS) {
      const oldest = this.buckets.keys().next().value;
      if (oldest !== undefined) this.buckets.delete(oldest);
    }
  }
}
