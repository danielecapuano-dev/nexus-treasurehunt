// In-memory sliding window rate limiter (resets on server restart)
// v1: replace with @upstash/ratelimit using same interface

interface WindowEntry {
  timestamps: number[];
}

const store = new Map<string, WindowEntry>();

interface LimitResult {
  allowed: boolean;
  remaining: number;
  resetAt: number; // Unix timestamp (seconds)
}

function check(key: string, limit: number, windowMs: number): LimitResult {
  const now = Date.now();
  const entry = store.get(key) ?? { timestamps: [] };

  // Evict timestamps outside the window
  entry.timestamps = entry.timestamps.filter((t) => t > now - windowMs);

  const resetAt = Math.ceil(((entry.timestamps[0] ?? now) + windowMs) / 1000);

  if (entry.timestamps.length >= limit) {
    store.set(key, entry);
    return { allowed: false, remaining: 0, resetAt };
  }

  entry.timestamps.push(now);
  store.set(key, entry);
  return { allowed: true, remaining: limit - entry.timestamps.length, resetAt };
}

export function checkRateLimit(
  ip: string,
  sessionId: string
): LimitResult {
  const ipResult = check(`ip:${ip}`, 5, 60_000);
  if (!ipResult.allowed) return ipResult;
  return check(`sid:${sessionId}`, 10, 60_000);
}
