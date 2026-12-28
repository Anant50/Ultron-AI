/**
 * ULTRON AI Desktop State Machine (pure, testable reducer).
 * Covers all 13 required application states, forced-visibility approval gating,
 * trust indicators, secret redaction in logs/history, and workspace navigation.
 */

import type { AppStateId, PlanStep, RunMode, UltronEvent } from "./protocol";
import { redactSecrets } from "./redact";

export type WorkspaceTab =
  | "assistant"
  | "dashboard"
  | "history"
  | "memory"
  | "workflows"
  | "developer"
  | "settings";

export interface ApprovalRequest {
  id: string;
  question: string;
  allowLabel: string;
  preview: string | null;
  previewInvalid: boolean;
  screenText: string[];
  target: string | null;
  seenDetails: boolean;
}

export interface GuideAnnotation {
  label: string;
  xPct: number;
  yPct: number;
  wPct: number;
  hPct: number;
}

export interface TaskHistoryEntry {
  id: string;
  instruction: string;
  mode: RunMode;
  outcome: "completed" | "failed" | "stopped";
  summary: string;
  steps: number;
  timestamp: string;
}

export interface MemoryItem {
  id: string;
  scope: string;
  note: string;
  enabled: boolean;
}

export interface WorkflowItem {
  id: string;
  name: string;
  description: string;
  mode: RunMode;
  prompt: string;
}

export interface DesktopState {
  appState: AppStateId;
  mode: RunMode;
  theme: "dark" | "light";
  highContrast: boolean;
  compactPill: boolean;
  activeTab: WorkspaceTab;
  mockMode: boolean;
  sessionId: string | null;
  taskId: string | null;
  instruction: string;
  statusMessage: string;
  observedApp: string | null;
  micActive: boolean;
  voiceNote: string;
  screenActive: boolean;
  controlActive: boolean;
  steps: PlanStep[];
  approval: ApprovalRequest | null;
  guideAnnotation: GuideAnnotation | null;
  historyQuery: string;
  eventLog: Array<{ ts: string; type: string; detail: string }>;
  history: TaskHistoryEntry[];
  memories: MemoryItem[];
  workflows: WorkflowItem[];
  settings: {
    provider: string;
    model: string;
    keepHistory: boolean;
    pauseOnInput: boolean;
    voiceEnabled: boolean;
    reducedMotion: boolean;
    logRedactionEnabled: boolean;
    logRetentionDays: number;
    notifyOnComplete: boolean;
  };
}

export const STATE_LABELS: Record<AppStateId, string> = {
  idle: "Idle",
  listening: "Listening",
  understanding: "Understanding",
  thinking: "Thinking",
  planning: "Planning",
  observing: "Observing",
  acting: "Acting",
  waiting_for_approval: "Waiting for approval",
  verifying: "Verifying",
  paused: "Paused",
  completed: "Completed",
  failed: "Failed",
  stopped: "Stopped",
};

export function createInitialState(): DesktopState {
  return {
    appState: "idle",
    mode: "act",
    theme: "dark",
    highContrast: false,
    compactPill: false,
    activeTab: "assistant",
    mockMode: true,
    sessionId: null,
    taskId: null,
    instruction: "",
    statusMessage: "Ready for voice or text instructions.",
    observedApp: null,
    micActive: false,
    voiceNote: "",
    screenActive: false,
    controlActive: false,
    steps: [],
    approval: null,
    guideAnnotation: null,
    historyQuery: "",
    eventLog: [],
    history: [],
    memories: [
      {
        id: "mem-1",
        scope: "General",
        note: "Prefer Dry-run mode when testing unfamiliar workflows.",
        enabled: true,
      },
    ],
    workflows: [
      {
        id: "wf-calc",
        name: "Verify Calculator (Mock Demo)",
        description: "Opens Calculator, runs a sample expression, and verifies the result.",
        mode: "dry",
        prompt: "Open Calculator and compute 12 * 7",
      },
      {
        id: "wf-notes",
        name: "Summarize Active Window (Mock Demo)",
        description: "Observes the focused window and produces a structured summary.",
        mode: "guide",
        prompt: "Guide me through summarizing the open document",
      },
    ],
    settings: {
      provider: "OpenRouter (configure in backend)",
      model: "Unconfigured — Mock Demo",
      keepHistory: true,
      pauseOnInput: true,
      voiceEnabled: false,
      reducedMotion: false,
      logRedactionEnabled: true,
      logRetentionDays: 7,
      notifyOnComplete: true,
    },
  };
}

/**
 * Security gate: user may only approve once the request details
 * have been reviewed, and never when a sent preview image was rejected.
 */
export function canApprove(state: DesktopState): boolean {
  if (state.appState !== "waiting_for_approval" || !state.approval) return false;
  if (state.approval.previewInvalid) return false;
  return state.approval.seenDetails;
}

function safeDetail(state: DesktopState, text: string): string {
  return state.settings.logRedactionEnabled ? redactSecrets(text) : text;
}

function appendLog(
  state: DesktopState,
  type: string,
  detail: string
): DesktopState["eventLog"] {
  const entry = {
    ts: new Date().toLocaleTimeString(),
    type,
    detail: safeDetail(state, detail),
  };
  return [entry, ...state.eventLog].slice(0, 100);
}

export function reduceEvent(state: DesktopState, event: UltronEvent): DesktopState {
  switch (event.type) {
    case "session_started":
      return {
        ...state,
        sessionId: event.sessionId,
        mockMode: event.mock,
        eventLog: appendLog(
          state,
          event.type,
          `v${event.version} (${event.mock ? "MOCK" : "LIVE"})`
        ),
      };

    case "instruction_received":
      return {
        ...state,
        appState: "understanding",
        taskId: event.task,
        instruction: safeDetail(state, event.text),
        statusMessage: `Understanding ${event.source} instruction…`,
        steps: [],
        approval: null,
        guideAnnotation: null,
        micActive: event.source === "voice",
        eventLog: appendLog(state, event.type, event.text),
      };

    case "thinking":
      return {
        ...state,
        appState: "thinking",
        statusMessage: event.note ?? "Reasoning about the task…",
        eventLog: appendLog(state, event.type, event.note ?? ""),
      };

    case "plan_generated":
      return {
        ...state,
        appState: "planning",
        steps: event.steps,
        statusMessage: `Plan ready (${event.steps.length} steps).`,
        eventLog: appendLog(state, event.type, `${event.steps.length} steps`),
      };

    case "screen_observed":
      return {
        ...state,
        appState: "observing",
        observedApp: event.targetApp,
        screenActive: true,
        guideAnnotation:
          state.mode === "guide"
            ? { label: `Target: ${event.targetApp}`, xPct: 18, yPct: 24, wPct: 64, hPct: 48 }
            : null,
        statusMessage: `Observing ${event.targetApp}…`,
        eventLog: appendLog(state, event.type, event.targetApp),
      };

    case "action_proposed":
      return {
        ...state,
        appState: "planning",
        statusMessage: `${event.dry ? "[Dry-run] " : ""}Proposed step ${event.n}: ${event.title}`,
        eventLog: appendLog(state, event.type, event.title),
      };

    case "approval_required":
      return {
        ...state,
        appState: "waiting_for_approval",
        controlActive: false,
        statusMessage: "Approval required before continuing.",
        approval: {
          id: event.id,
          question: safeDetail(state, event.question),
          allowLabel: event.allowLabel,
          preview: event.preview && event.preview.length > 0 ? event.preview : null,
          previewInvalid: event.preview === "",
          screenText: (event.screenText ?? []).map((line) => safeDetail(state, line)),
          target: event.target ?? null,
          seenDetails: false,
        },
        eventLog: appendLog(state, event.type, event.question),
      };

    case "action_executing":
      return {
        ...state,
        appState: "acting",
        approval: null,
        controlActive: state.mode === "act",
        statusMessage: `Executing step ${event.n}: ${event.title}`,
        steps: state.steps.map((s) =>
          s.n === event.n ? { ...s, status: "active" } : s
        ),
        eventLog: appendLog(state, event.type, event.title),
      };

    case "action_completed":
      return {
        ...state,
        controlActive: false,
        steps: state.steps.map((s) =>
          s.n === event.n ? { ...s, status: "done" } : s
        ),
        statusMessage: `Completed step ${event.n}: ${event.title}`,
        eventLog: appendLog(state, event.type, event.title),
      };

    case "verification_completed":
      return {
        ...state,
        appState: "verifying",
        controlActive: false,
        statusMessage: event.passed
          ? `Verified: ${event.summary}`
          : `Verification issue: ${event.summary}`,
        eventLog: appendLog(
          state,
          event.type,
          `${event.passed ? "PASS" : "FAIL"} — ${event.summary}`
        ),
      };

    case "task_paused":
      return {
        ...state,
        appState: "paused",
        controlActive: false,
        statusMessage: `Paused: ${event.reason}`,
        eventLog: appendLog(state, event.type, event.reason),
      };

    case "task_resumed":
      return {
        ...state,
        appState: "thinking",
        statusMessage: "Resumed task execution.",
        eventLog: appendLog(state, event.type, ""),
      };

    case "task_failed": {
      const entry: TaskHistoryEntry = {
        id: event.task,
        instruction: safeDetail(state, state.instruction || "(unknown task)"),
        mode: state.mode,
        outcome: "failed",
        summary: safeDetail(state, event.reason),
        steps: state.steps.length,
        timestamp: new Date().toLocaleTimeString(),
      };
      return {
        ...state,
        appState: "failed",
        micActive: false,
        screenActive: false,
        controlActive: false,
        approval: null,
        guideAnnotation: null,
        statusMessage: `Failed: ${event.reason}`,
        history: state.settings.keepHistory ? [entry, ...state.history].slice(0, 200) : state.history,
        eventLog: appendLog(state, event.type, event.reason),
      };
    }

    case "task_completed": {
      const entry: TaskHistoryEntry = {
        id: event.task,
        instruction: safeDetail(state, state.instruction || "(unknown task)"),
        mode: state.mode,
        outcome: "completed",
        summary: safeDetail(state, event.summary),
        steps: event.steps,
        timestamp: new Date().toLocaleTimeString(),
      };
      return {
        ...state,
        appState: "completed",
        micActive: false,
        screenActive: false,
        controlActive: false,
        approval: null,
        guideAnnotation: null,
        statusMessage: event.summary,
        history: state.settings.keepHistory ? [entry, ...state.history].slice(0, 200) : state.history,
        eventLog: appendLog(state, event.type, event.summary),
      };
    }

    case "emergency_stop": {
      const entry: TaskHistoryEntry = {
        id: event.task || `stop-${Date.now()}`,
        instruction: safeDetail(state, state.instruction || "(stopped)"),
        mode: state.mode,
        outcome: "stopped",
        summary: safeDetail(state, event.reason),
        steps: state.steps.length,
        timestamp: new Date().toLocaleTimeString(),
      };
      return {
        ...state,
        appState: "stopped",
        micActive: false,
        screenActive: false,
        controlActive: false,
        approval: null,
        guideAnnotation: null,
        statusMessage: `Emergency stop: ${event.reason}`,
        history: state.settings.keepHistory ? [entry, ...state.history].slice(0, 200) : state.history,
        eventLog: appendLog(state, event.type, event.reason),
      };
    }
  }
}
