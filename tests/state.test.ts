import { describe, expect, it } from "vitest";
import { canApprove, createInitialState, reduceEvent, STATE_LABELS } from "../src/core/state";

describe("desktop state machine", () => {
  it("defines all 13 required application states", () => {
    expect(Object.keys(STATE_LABELS)).toHaveLength(13);
  });

  it("blocks approval until user reviews details", () => {
    let s = createInitialState();
    s = reduceEvent(s, {
      type: "approval_required",
      task: "t-1",
      id: "a-1",
      question: "Click Submit?",
      allowLabel: "Allow",
      screenText: ["Form total: $10"],
    });
    expect(s.appState).toBe("waiting_for_approval");
    expect(canApprove(s)).toBe(false);

    s = { ...s, approval: { ...s.approval!, seenDetails: true } };
    expect(canApprove(s)).toBe(true);
  });

  it("redacts secrets in event log and instructions when enabled", () => {
    let s = createInitialState();
    s = reduceEvent(s, {
      type: "instruction_received",
      task: "t-2",
      text: "Send key sk-1234567890abcdef1234",
      source: "text",
    });
    expect(s.instruction).toBe("Send key [REDACTED]");
    expect(s.eventLog[0]?.detail).toBe("Send key [REDACTED]");
  });

  it("shows guide annotation preview only in guide mode", () => {
    let s = createInitialState();
    s.mode = "guide";
    s = reduceEvent(s, { type: "screen_observed", task: "t-3", targetApp: "Calculator" });
    expect(s.guideAnnotation?.label).toBe("Target: Calculator");

    s = reduceEvent(s, { type: "task_completed", task: "t-3", summary: "Done", steps: 1 });
    expect(s.guideAnnotation).toBeNull();
  });

  it("clears active indicators on emergency stop", () => {
    let s = createInitialState();
    s = reduceEvent(s, { type: "screen_observed", task: "t-1", targetApp: "Browser" });
    expect(s.screenActive).toBe(true);

    s = reduceEvent(s, { type: "emergency_stop", task: "t-1", reason: "Esc Esc" });
    expect(s.appState).toBe("stopped");
    expect(s.screenActive).toBe(false);
    expect(s.controlActive).toBe(false);
    expect(s.micActive).toBe(false);
  });
});
