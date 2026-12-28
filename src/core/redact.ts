/**
 * Secret detection and redaction helper for ULTRON AI desktop frontend.
 * Mitigates accidental exposure of API keys or tokens in UI logs, memory notes,
 * exported history, or local preferences.
 */

const SECRET_PATTERNS: RegExp[] = [
  /\bsk-[A-Za-z0-9_-]{16,}\b/g, // OpenAI / OpenRouter-style keys
  /\bAIza[0-9A-Za-z_-]{20,}\b/g, // Google / Gemini API keys
  /\bgh[pousr]_[A-Za-z0-9]{20,}\b/g, // GitHub tokens
  /\bAKIA[0-9A-Z]{16}\b/g, // AWS Access Key IDs
  /\bBearer\s+[A-Za-z0-9._-]{20,}\b/gi, // Bearer tokens
  /\b(?:api[_-]?key|secret|password|token)\s*[:=]\s*["']?[^\s"']{8,}["']?/gi,
];

/** Returns true if text appears to contain a credential or API key. */
export function containsPotentialSecret(text: string): boolean {
  return SECRET_PATTERNS.some((pattern) => {
    pattern.lastIndex = 0;
    return pattern.test(text);
  });
}

/** Replaces detected secrets with `[REDACTED]`. */
export function redactSecrets(text: string): string {
  let out = text;
  for (const pattern of SECRET_PATTERNS) {
    pattern.lastIndex = 0;
    out = out.replace(pattern, "[REDACTED]");
  }
  return out;
}
