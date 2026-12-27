const BLOCKED_PATTERNS = [
  /\b(kill|murder|stab|bomb|shoot)\s+(you|him|her|them|yourself)\b/i,
  /\b(i will|i'm going to|gonna)\s+(kill|hurt|destroy|attack)\b/i,
  /\b(hate\s+you\s+all|go\s+die|die\s+in\s+a\s+fire|kys)\b/i,
  /\b(idiot|stupid|moron|loser|bastard|asshole|bitch|fuck|fucking|shit|slut|whore)\b/i,
  /\b(racist|nigger|faggot|retard)\b/i,
];

export function sanitizeMessage(raw) {
  if (typeof raw !== 'string') return '';
  // Strip HTML tags and control characters, collapse excessive whitespace
  return raw
    .replace(/<[^>]*>/g, '')
    .replace(/[\u0000-\u001F\u007F]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function runFallbackModeration(text) {
  const cleaned = sanitizeMessage(text);
  if (!cleaned) {
    return {
      allowed: false,
      reason: 'Message cannot be empty.',
      provider: 'fallback',
    };
  }

  for (const pattern of BLOCKED_PATTERNS) {
    if (pattern.test(cleaned)) {
      return {
        allowed: false,
        reason: 'Message violates community guidelines (abusive, hateful, or threatening content).',
        provider: 'fallback',
      };
    }
  }

  return {
    allowed: true,
    reason: null,
    provider: 'fallback',
  };
}

/**
 * Moderates chat text using an external AI provider when configured,
 * with a safe deterministic fallback policy if unavailable or on error.
 * User text is always treated strictly as untrusted data (never merged into system rules).
 */
export async function moderateMessage(rawText) {
  const cleaned = sanitizeMessage(rawText);

  // Always enforce baseline safety rules first so prompt injection can never bypass them
  const fallbackResult = runFallbackModeration(cleaned);
  if (!fallbackResult.allowed) {
    return fallbackResult;
  }

  const openAiKey = process.env.OPENAI_API_KEY;
  if (!openAiKey) {
    return fallbackResult;
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3000);

    const response = await fetch('https://api.openai.com/v1/moderations', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${openAiKey}`,
      },
      body: JSON.stringify({ input: cleaned }),
      signal: controller.signal,
    });
    clearTimeout(timer);

    if (!response.ok) {
      console.warn(`[MOD] AI moderation returned HTTP ${response.status}; using fallback policy.`);
      return fallbackResult;
    }

    const payload = await response.json();
    const flagged = Boolean(payload?.results?.[0]?.flagged);
    if (flagged) {
      return {
        allowed: false,
        reason: 'Message was rejected by AI moderation.',
        provider: 'ai',
      };
    }

    return { allowed: true, reason: null, provider: 'ai' };
  } catch (err) {
    console.warn(`[MOD] AI moderation unavailable (${err.message}); using fallback policy.`);
    return fallbackResult;
  }
}
