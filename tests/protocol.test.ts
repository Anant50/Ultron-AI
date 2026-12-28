import { describe, expect, it } from "vitest";
import { isPreviewDataUrl, isScreenText, parseEvent } from "../src/core/protocol";

describe("protocol validation", () => {
  it("accepts valid session_started event", () => {
    const ev = parseEvent(
      JSON.stringify({
        dir: "event",
        type: "session_started",
        version: "1.0-draft",
        sessionId: "s-1",
        mock: true,
      })
    );
    expect(ev).toEqual({
      type: "session_started",
      version: "1.0-draft",
      sessionId: "s-1",
      mock: true,
    });
  });

  it("rejects malformed JSON and unknown events", () => {
    expect(parseEvent("{bad json")).toBeNull();
    expect(parseEvent(JSON.stringify({ dir: "event", type: "evil_cmd" }))).toBeNull();
  });

  it("blocks SVG and remote URLs in preview images", () => {
    expect(isPreviewDataUrl("data:image/svg+xml;base64,PHN2Zz4=")).toBe(false);
    expect(isPreviewDataUrl("https://evil.example/a.png")).toBe(false);
    expect(isPreviewDataUrl("data:image/png;base64,iVBORw0KGgo=")).toBe(true);
  });

  it("enforces screen text bounds", () => {
    expect(isScreenText(["ok"])).toBe(true);
    expect(isScreenText(Array(9).fill("x"))).toBe(false);
    expect(isScreenText(["a".repeat(81)])).toBe(false);
  });
});
