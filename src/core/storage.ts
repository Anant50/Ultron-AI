/**
 * Safe localStorage persistence for non-sensitive ULTRON AI desktop preferences.
 * API keys and credentials are NEVER stored here (must use OS Credential Manager).
 */

import type { DesktopState, MemoryItem, TaskHistoryEntry, WorkflowItem } from "./state";
import { containsPotentialSecret, redactSecrets } from "./redact";

const STORAGE_KEY = "ultron-ai.desktop.prefs.v1";

export interface PersistedPrefs {
  theme: "dark" | "light";
  mode: DesktopState["mode"];
  highContrast: boolean;
  settings: DesktopState["settings"];
  memories: MemoryItem[];
  workflows: WorkflowItem[];
  history: TaskHistoryEntry[];
}

export function loadPersistedPrefs(): Partial<PersistedPrefs> {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return {};
    const obj = parsed as Partial<PersistedPrefs>;
    return {
      ...(obj.theme === "light" || obj.theme === "dark" ? { theme: obj.theme } : {}),
      ...(obj.mode === "act" || obj.mode === "guide" || obj.mode === "dry"
        ? { mode: obj.mode }
        : {}),
      ...(typeof obj.highContrast === "boolean" ? { highContrast: obj.highContrast } : {}),
      ...(obj.settings && typeof obj.settings === "object" ? { settings: obj.settings } : {}),
      ...(Array.isArray(obj.memories)
        ? {
            memories: obj.memories.filter(
              (m) =>
                m &&
                typeof m.id === "string" &&
                typeof m.scope === "string" &&
                typeof m.note === "string" &&
                !containsPotentialSecret(m.note)
            ),
          }
        : {}),
      ...(Array.isArray(obj.workflows) ? { workflows: obj.workflows } : {}),
      ...(Array.isArray(obj.history)
        ? {
            history: obj.history.slice(0, 200).map((h) => ({
              ...h,
              instruction: redactSecrets(String(h.instruction ?? "")),
              summary: redactSecrets(String(h.summary ?? "")),
            })),
          }
        : {}),
    };
  } catch {
    return {};
  }
}

export function savePersistedPrefs(state: DesktopState): void {
  try {
    const safeMemories = state.memories
      .filter((m) => !containsPotentialSecret(m.note))
      .slice(0, 100);
    const safeHistory = state.settings.keepHistory
      ? state.history.slice(0, 200).map((h) => ({
          ...h,
          instruction: redactSecrets(h.instruction),
          summary: redactSecrets(h.summary),
        }))
      : [];

    const payload: PersistedPrefs = {
      theme: state.theme,
      mode: state.mode,
      highContrast: state.highContrast,
      settings: state.settings,
      memories: safeMemories,
      workflows: state.workflows.slice(0, 100),
      history: safeHistory,
    };
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Ignore storage quota or private-mode errors gracefully.
  }
}

export function clearPersistedPrefs(): void {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore errors.
  }
}
