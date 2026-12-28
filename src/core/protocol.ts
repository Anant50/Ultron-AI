/**
 * ULTRON AI Desktop ↔ Core Intelligence Wire Protocol (v1 draft).
 *
 * Adapted from openSkydive `src/core/protocol.ts`
 * (Apache-2.0, commit 72e0fb1affbb0944f5c43f1f26550bbf0537a46c).
 * Modified for ULTRON AI: extended with structured lifecycle events
 * (session_started, instruction_received, plan_generated, screen_observed,
 * action_proposed, action_completed, verification_completed).
 *
 * NOTE: Final shared contract must be confirmed with ChatGPT + Codex in API_CONTRACT.md.
 */

export const PROTOCOL_VERSION = "1.0-draft";

export type RunMode = "act" | "guide" | "dry";

export type AppStateId =
  | "idle"
  | "listening"
  | "understanding"
  | "thinking"
  | "planning"
  | "observing"
  | "acting"
  | "waiting_for_approval"
  | "verifying"
  | "paused"
  | "completed"
  | "failed"
  | "stopped";

export interface PlanStep {
  n: number;
  title: string;
  status: "pending" | "active" | "done" | "failed" | "skipped";
}

export type UltronEvent =
  | { type: "session_started"; version: string; sessionId: string; mock: boolean }
  | { type: "instruction_received"; task: string; text: string; source: "voice" | "text" }
  | { type: "thinking"; task: string; note?: string }
  | { type: "plan_generated"; task: string; steps: PlanStep[] }
  | { type: "screen_observed"; task: string; targetApp: string; preview?: string }
  | { type: "action_proposed"; task: string; n: number; title: string; dry: boolean }
  | {
      type: "approval_required";
      task: string;
      id: string;
      question: string;
      allowLabel: string;
      preview?: string;
      screenText?: string[];
      target?: string;
    }
  | { type: "action_executing"; task: string; n: number; title: string }
  | { type: "action_completed"; task: string; n: number; title: string }
  | { type: "verification_completed"; task: string; passed: boolean; summary: string }
  | { type: "task_paused"; task: string; reason: string; resumable: boolean }
  | { type: "task_resumed"; task: string }
  | { type: "task_failed"; task: string; reason: string; detail: string }
  | { type: "task_completed"; task: string; summary: string; steps: number }
  | { type: "emergency_stop"; task: string; reason: string };

export type UltronCommand =
  | { type: "start"; task: string; text: string; mode: RunMode }
  | { type: "pause"; task: string }
  | { type: "resume"; task: string }
  | { type: "stop"; task: string }
  | { type: "emergency_stop"; task: string; reason: string }
  | { type: "approve"; task: string; id: string; allow: boolean }
  | { type: "set_mode"; mode: RunMode };

/** Max inline preview data URL length: 96 KiB. */
export const PREVIEW_MAX_LENGTH = 98_304;
const PREVIEW_DATA_URL = /^data:image\/(?:jpeg|png);base64,[A-Za-z0-9+/=]+$/;

/**
 * Allows only small inline JPEG or PNG data URLs.
 * Blocks SVG, remote URLs, and scripts from reaching any `<img src>`.
 */
export function isPreviewDataUrl(value: unknown): value is string {
  return (
    typeof value === "string" &&
    value.length <= PREVIEW_MAX_LENGTH &&
    PREVIEW_DATA_URL.test(value)
  );
}

export const SCREEN_TEXT_MAX_LINES = 8;
export const SCREEN_TEXT_MAX_CHARS = 80;
export const TARGET_MAX_CHARS = 200;

export function isScreenText(value: unknown): value is string[] {
  return (
    Array.isArray(value) &&
    value.length <= SCREEN_TEXT_MAX_LINES &&
    value.every(
      (line) => typeof line === "string" && [...line].length <= SCREEN_TEXT_MAX_CHARS
    )
  );
}

export function isTarget(value: unknown): value is string {
  return typeof value === "string" && [...value].length <= TARGET_MAX_CHARS;
}

const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v);

const KNOWN_EVENTS = new Set<UltronEvent["type"]>([
  "session_started",
  "instruction_received",
  "thinking",
  "plan_generated",
  "screen_observed",
  "action_proposed",
  "approval_required",
  "action_executing",
  "action_completed",
  "verification_completed",
  "task_paused",
  "task_resumed",
  "task_failed",
  "task_completed",
  "emergency_stop",
]);

/**
 * Parses and validates one JSONL event line from the backend.
 * Returns `null` for malformed, unknown, or unsafe payloads.
 */
export function parseEvent(line: string): UltronEvent | null {
  let raw: unknown;
  try {
    raw = JSON.parse(line);
  } catch {
    return null;
  }
  if (!isRecord(raw) || raw["dir"] !== "event") return null;
  const type = raw["type"];
  if (typeof type !== "string" || !KNOWN_EVENTS.has(type as UltronEvent["type"])) {
    return null;
  }

  switch (type) {
    case "session_started":
      if (
        typeof raw["version"] !== "string" ||
        typeof raw["sessionId"] !== "string" ||
        typeof raw["mock"] !== "boolean"
      ) {
        return null;
      }
      return {
        type,
        version: raw["version"],
        sessionId: raw["sessionId"],
        mock: raw["mock"],
      };

    case "instruction_received":
      if (
        typeof raw["task"] !== "string" ||
        typeof raw["text"] !== "string" ||
        (raw["source"] !== "voice" && raw["source"] !== "text")
      ) {
        return null;
      }
      return { type, task: raw["task"], text: raw["text"], source: raw["source"] };

    case "thinking":
      if (typeof raw["task"] !== "string") return null;
      return typeof raw["note"] === "string"
        ? { type, task: raw["task"], note: raw["note"] }
        : { type, task: raw["task"] };

    case "plan_generated":
      if (typeof raw["task"] !== "string" || !Array.isArray(raw["steps"])) return null;
      return {
        type,
        task: raw["task"],
        steps: raw["steps"].filter(
          (s): s is PlanStep =>
            isRecord(s) &&
            typeof s["n"] === "number" &&
            typeof s["title"] === "string" &&
            ["pending", "active", "done", "failed", "skipped"].includes(
              String(s["status"])
            )
        ),
      };

    case "screen_observed":
      if (typeof raw["task"] !== "string" || typeof raw["targetApp"] !== "string") {
        return null;
      }
      return {
        type,
        task: raw["task"],
        targetApp: raw["targetApp"],
        ...(isPreviewDataUrl(raw["preview"]) ? { preview: raw["preview"] } : {}),
      };

    case "action_proposed":
      if (
        typeof raw["task"] !== "string" ||
        typeof raw["n"] !== "number" ||
        typeof raw["title"] !== "string" ||
        typeof raw["dry"] !== "boolean"
      ) {
        return null;
      }
      return { type, task: raw["task"], n: raw["n"], title: raw["title"], dry: raw["dry"] };

    case "approval_required": {
      if (
        typeof raw["task"] !== "string" ||
        typeof raw["id"] !== "string" ||
        typeof raw["question"] !== "string" ||
        typeof raw["allowLabel"] !== "string"
      ) {
        return null;
      }
      const preview =
        "preview" in raw
          ? isPreviewDataUrl(raw["preview"])
            ? raw["preview"]
            : ""
          : undefined;
      const textBroken = "screenText" in raw && !isScreenText(raw["screenText"]);
      const targetBroken = "target" in raw && !isTarget(raw["target"]);
      return {
        type,
        task: raw["task"],
        id: raw["id"],
        question: raw["question"],
        allowLabel: raw["allowLabel"],
        ...(preview !== undefined || textBroken || targetBroken
          ? { preview: textBroken || targetBroken ? "" : preview }
          : {}),
        ...(isScreenText(raw["screenText"]) ? { screenText: [...raw["screenText"]] } : {}),
        ...(isTarget(raw["target"]) ? { target: raw["target"] } : {}),
      };
    }

    case "action_executing":
    case "action_completed":
      if (
        typeof raw["task"] !== "string" ||
        typeof raw["n"] !== "number" ||
        typeof raw["title"] !== "string"
      ) {
        return null;
      }
      return { type, task: raw["task"], n: raw["n"], title: raw["title"] };

    case "verification_completed":
      if (
        typeof raw["task"] !== "string" ||
        typeof raw["passed"] !== "boolean" ||
        typeof raw["summary"] !== "string"
      ) {
        return null;
      }
      return { type, task: raw["task"], passed: raw["passed"], summary: raw["summary"] };

    case "task_paused":
      if (
        typeof raw["task"] !== "string" ||
        typeof raw["reason"] !== "string" ||
        typeof raw["resumable"] !== "boolean"
      ) {
        return null;
      }
      return { type, task: raw["task"], reason: raw["reason"], resumable: raw["resumable"] };

    case "task_resumed":
      if (typeof raw["task"] !== "string") return null;
      return { type, task: raw["task"] };

    case "task_failed":
      if (
        typeof raw["task"] !== "string" ||
        typeof raw["reason"] !== "string" ||
        typeof raw["detail"] !== "string"
      ) {
        return null;
      }
      return { type, task: raw["task"], reason: raw["reason"], detail: raw["detail"] };

    case "task_completed":
      if (
        typeof raw["task"] !== "string" ||
        typeof raw["summary"] !== "string" ||
        typeof raw["steps"] !== "number"
      ) {
        return null;
      }
      return {
        type,
        task: raw["task"],
        summary: raw["summary"],
        steps: raw["steps"],
      };

    case "emergency_stop":
      if (typeof raw["task"] !== "string" || typeof raw["reason"] !== "string") {
        return null;
      }
      return { type, task: raw["task"], reason: raw["reason"] };

    default:
      return null;
  }
}

export function serializeCommand(cmd: UltronCommand): string {
  return JSON.stringify({ dir: "command", ...cmd });
}
