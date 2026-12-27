const MAX_MESSAGES = 5;
const WINDOW_MS = 10_000;

// Map<userId, number[] (timestamps in ms)>
const userTimestamps = new Map();

export function checkChatRateLimit(userId, now = Date.now()) {
  const key = String(userId);
  const cutoff = now - WINDOW_MS;
  const recent = (userTimestamps.get(key) || []).filter((ts) => ts > cutoff);

  if (recent.length >= MAX_MESSAGES) {
    const oldestInWindow = recent[0];
    const retryAfterMs = Math.max(100, oldestInWindow + WINDOW_MS - now);
    userTimestamps.set(key, recent);
    return { allowed: false, retryAfterMs, remaining: 0 };
  }

  recent.push(now);
  userTimestamps.set(key, recent);
  return {
    allowed: true,
    retryAfterMs: 0,
    remaining: MAX_MESSAGES - recent.length,
  };
}

export function resetChatRateLimits() {
  userTimestamps.clear();
}
