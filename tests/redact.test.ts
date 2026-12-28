import { describe, expect, it } from "vitest";
import { containsPotentialSecret, redactSecrets } from "../src/core/redact";

describe("secret redaction", () => {
  it("detects common API key patterns", () => {
    expect(containsPotentialSecret("sk-1234567890abcdef1234")).toBe(true);
    expect(containsPotentialSecret("AIzaSyA1234567890abcdef123456")).toBe(true);
    expect(containsPotentialSecret("ghp_1234567890abcdef12345")).toBe(true);
    expect(containsPotentialSecret("Prefer dark mode")).toBe(false);
  });

  it("redacts secrets in log strings", () => {
    const out = redactSecrets("Using key sk-1234567890abcdef1234 for call");
    expect(out).toBe("Using key [REDACTED] for call");
    expect(out).not.toContain("sk-1234567890abcdef1234");
  });
});
