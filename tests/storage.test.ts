import { beforeEach, describe, expect, it } from "vitest";
import { createInitialState } from "../src/core/state";
import { clearPersistedPrefs, loadPersistedPrefs, savePersistedPrefs } from "../src/core/storage";

describe("safe local storage persistence", () => {
  beforeEach(() => {
    clearPersistedPrefs();
  });

  it("persists non-sensitive preferences and strips secrets from memories/history", () => {
    const s = createInitialState();
    s.theme = "light";
    s.highContrast = true;
    s.memories = [
      { id: "m1", scope: "Safe", note: "Use dry run first", enabled: true },
      { id: "m2", scope: "Bad", note: "api_key=supersecretvalue123", enabled: true },
    ];
    s.history = [
      {
        id: "h1",
        instruction: "Run with sk-1234567890abcdef1234",
        mode: "dry",
        outcome: "completed",
        summary: "Done",
        steps: 1,
        timestamp: "12:00:00",
      },
    ];

    savePersistedPrefs(s);
    const loaded = loadPersistedPrefs();

    expect(loaded.theme).toBe("light");
    expect(loaded.highContrast).toBe(true);
    expect(loaded.memories).toHaveLength(1);
    expect(loaded.memories?.[0]?.note).toBe("Use dry run first");
    expect(loaded.history?.[0]?.instruction).toBe("Run with [REDACTED]");
  });
});
