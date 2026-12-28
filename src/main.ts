import "./styles/app.css";
import {
  STATE_LABELS,
  canApprove,
  createInitialState,
  reduceEvent,
  type DesktopState,
  type WorkspaceTab,
} from "./core/state";
import type { RunMode } from "./core/protocol";
import { containsPotentialSecret } from "./core/redact";
import { loadPersistedPrefs, savePersistedPrefs } from "./core/storage";
import { MockTransport } from "./transport/mockTransport";
import { createVoiceMeter } from "./ui/voice";

let state: DesktopState = {
  ...createInitialState(),
  ...loadPersistedPrefs(),
};
let memoryError = "";
let workflowError = "";
let voiceLevels = [0.25, 0.25, 0.25, 0.25, 0.25];

const transport = new MockTransport();
const voiceMeter = createVoiceMeter();
const root = document.getElementById("app")!;

let lastEscTime = 0;
window.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    const now = Date.now();
    if (now - lastEscTime < 600) {
      triggerEmergencyStop("Double-Esc pressed");
    }
    lastEscTime = now;
  }
});

transport.onEvent((event) => {
  state = reduceEvent(state, event);
  if (
    event.type === "task_completed" ||
    event.type === "task_failed" ||
    event.type === "emergency_stop"
  ) {
    savePersistedPrefs(state);
    if (event.type === "task_completed" && state.settings.notifyOnComplete) {
      notifyUser("ULTRON AI", event.summary);
    }
  }
  render();
});

transport.start();

function notifyUser(title: string, body: string): void {
  if (typeof Notification !== "undefined" && Notification.permission === "granted") {
    new Notification(title, { body });
  }
}

function triggerEmergencyStop(reason: string): void {
  voiceMeter.stop();
  transport.send({
    type: "emergency_stop",
    task: state.taskId ?? "",
    reason,
  });
}

function escapeHtml(text: string): string {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function persistAndRender(): void {
  savePersistedPrefs(state);
  render();
}

function renderTopbar(): string {
  return `
    <header class="topbar">
      <div class="brand">
        <span>ULTRON AI</span>
        ${state.mockMode ? '<span class="mock-badge">MOCK / DEMO MODE</span>' : ""}
      </div>
      <div class="trust-indicators" aria-live="polite">
        <span class="pill-badge ${state.micActive ? "active" : ""}">Mic: ${state.micActive ? "ON" : "Off"}</span>
        <span class="pill-badge ${state.screenActive ? "active" : ""}">Screen: ${state.screenActive ? "Observing" : "Off"}</span>
        <span class="pill-badge ${state.controlActive ? "danger" : ""}">Control: ${state.controlActive ? "Active" : "Idle"}</span>
        <button class="btn" id="btn-pill">${state.compactPill ? "Expand" : "Floating Pill"}</button>
        <button class="btn" id="btn-theme">${state.theme === "dark" ? "Light" : "Dark"} Theme</button>
        <button class="btn btn-danger" id="btn-estop" title="Shortcut: Esc Esc">Emergency Stop</button>
      </div>
    </header>
  `;
}

function renderSidebar(): string {
  const tabs: Array<[WorkspaceTab, string]> = [
    ["assistant", "Assistant"],
    ["dashboard", "Live Dashboard"],
    ["history", "Task History"],
    ["memory", "Memory"],
    ["workflows", "Workflows"],
    ["developer", "Developer"],
    ["settings", "Settings"],
  ];
  return `
    <nav class="sidebar" aria-label="Main navigation">
      ${tabs
        .map(
          ([id, label]) =>
            `<button class="nav-btn ${state.activeTab === id ? "active" : ""}" data-tab="${id}">${label}</button>`
        )
        .join("")}
    </nav>
  `;
}

function renderApproval(): string {
  const a = state.approval;
  if (!a) return "";
  const allowed = canApprove(state);
  return `
    <div class="approval-box" role="alertdialog" aria-labelledby="appr-title">
      <strong id="appr-title">Approval Required</strong>
      <p>${escapeHtml(a.question)}</p>
      ${a.target ? `<div class="muted">Target: ${escapeHtml(a.target)}</div>` : ""}
      ${
        a.screenText.length > 0
          ? `<div class="untrusted-quote"><strong>Untrusted screen text:</strong><br/>${a.screenText
              .map(escapeHtml)
              .join("<br/>")}</div>`
          : ""
      }
      ${
        a.previewInvalid
          ? `<p class="error-text">Preview image rejected by security validator. Approval disabled.</p>`
          : ""
      }
      <label class="muted" style="display:flex;align-items:center;gap:6px;margin:8px 0;">
        <input type="checkbox" id="chk-seen" ${a.seenDetails ? "checked" : ""} />
        I have reviewed the proposed action and untrusted screen text.
      </label>
      <div class="controls-row">
        <button class="btn btn-primary" id="btn-approve" ${allowed ? "" : "disabled"}>${escapeHtml(a.allowLabel)}</button>
        <button class="btn" id="btn-deny">Deny</button>
      </div>
    </div>
  `;
}

function renderFloatingPill(): string {
  return `
    <aside class="floating-pill-shell" aria-label="Floating ULTRON AI assistant">
      <div class="orb" data-state="${state.appState}" role="img" aria-label="${STATE_LABELS[state.appState]}"></div>
      <div style="min-width:140px">
        <strong style="font-size:13px">${STATE_LABELS[state.appState]}</strong>
        <div class="muted" style="font-size:11px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:200px;">${escapeHtml(state.statusMessage)}</div>
      </div>
      <button class="btn" id="btn-pill-expand">Open</button>
      <button class="btn btn-danger" id="btn-pill-estop">Stop</button>
    </aside>
  `;
}

function renderAssistant(): string {
  const isRunning =
    state.appState !== "idle" &&
    state.appState !== "completed" &&
    state.appState !== "failed" &&
    state.appState !== "stopped";
  return `
    <section class="card">
      <div class="floating-header">
        <div class="orb" data-state="${state.appState}" role="img" aria-label="ULTRON AI state: ${STATE_LABELS[state.appState]}"></div>
        <div>
          <h2 style="margin:0">${STATE_LABELS[state.appState]}</h2>
          <div class="muted" aria-live="polite">${escapeHtml(state.statusMessage)}</div>
          <div class="waveform ${state.micActive || state.appState === "listening" ? "active" : ""}" aria-hidden="true">
            ${voiceLevels
              .map(
                (lvl) =>
                  `<span class="wave-bar" style="transform: scaleY(${(0.5 + lvl * 2).toFixed(2)})"></span>`
              )
              .join("")}
          </div>
          ${state.voiceNote ? `<div class="muted" style="font-size:12px;margin-top:4px;">${escapeHtml(state.voiceNote)}</div>` : ""}
        </div>
      </div>

      <div class="controls-row">
        <select id="sel-mode" aria-label="Execution mode">
          <option value="act" ${state.mode === "act" ? "selected" : ""}>Act Mode</option>
          <option value="guide" ${state.mode === "guide" ? "selected" : ""}>Guide Mode</option>
          <option value="dry" ${state.mode === "dry" ? "selected" : ""}>Dry-run Mode</option>
        </select>
        <input class="input-grow" type="text" id="inp-instruction" placeholder="Type an instruction for ULTRON AI (mock demo)…" value="${escapeHtml(state.instruction)}" />
        <button class="btn btn-primary" id="btn-run">Run Task</button>
        <button class="btn" id="btn-mic">${state.micActive ? "Stop Mic" : "Voice Input"}</button>
      </div>

      <div class="controls-row">
        <button class="btn" id="btn-pause" ${isRunning && state.appState !== "paused" ? "" : "disabled"}>Pause</button>
        <button class="btn" id="btn-resume" ${state.appState === "paused" ? "" : "disabled"}>Resume</button>
        <button class="btn" id="btn-stop" ${isRunning ? "" : "disabled"}>Stop</button>
        <span class="muted">Tip: Press <code>Esc</code> twice for Emergency Stop.</span>
      </div>

      ${renderApproval()}

      ${
        state.guideAnnotation
          ? `<div class="guide-stage" aria-label="Screen highlight preview">
              <div class="guide-box" style="left:${state.guideAnnotation.xPct}%;top:${state.guideAnnotation.yPct}%;width:${state.guideAnnotation.wPct}%;height:${state.guideAnnotation.hPct}%">
                ${escapeHtml(state.guideAnnotation.label)}
              </div>
            </div>`
          : ""
      }
    </section>

    <section class="card">
      <h3 style="margin-top:0">Current Plan</h3>
      ${
        state.steps.length === 0
          ? `<div class="muted">No active plan yet. Run a task above to test the mock lifecycle.</div>`
          : `<div class="list">${state.steps
              .map(
                (s) =>
                  `<div class="list-item"><span>${s.n}. ${escapeHtml(s.title)}</span><span class="pill-badge">${s.status}</span></div>`
              )
              .join("")}</div>`
      }
    </section>
  `;
}

function renderDashboard(): string {
  const doneCount = state.history.filter((h) => h.outcome === "completed").length;
  const failCount = state.history.filter((h) => h.outcome === "failed").length;
  const stopCount = state.history.filter((h) => h.outcome === "stopped").length;
  return `
    <section class="card">
      <h2 style="margin-top:0">Live Task Execution Dashboard</h2>
      <div class="list">
        <div class="list-item"><span>Session ID</span><code>${escapeHtml(state.sessionId ?? "none")}</code></div>
        <div class="list-item"><span>Current State</span><strong>${STATE_LABELS[state.appState]}</strong></div>
        <div class="list-item"><span>Mode</span><code>${state.mode}</code></div>
        <div class="list-item"><span>Observed App</span><span>${escapeHtml(state.observedApp ?? "None")}</span></div>
        <div class="list-item"><span>Backend Connection</span><span>${state.mockMode ? "Mock Transport (isolated frontend)" : "Live Backend"}</span></div>
        <div class="list-item"><span>Session Summary</span><span>${doneCount} completed · ${failCount} failed · ${stopCount} stopped</span></div>
      </div>
    </section>
  `;
}

function renderHistory(): string {
  const q = state.historyQuery.trim().toLowerCase();
  const filtered = q
    ? state.history.filter(
        (h) =>
          h.instruction.toLowerCase().includes(q) ||
          h.summary.toLowerCase().includes(q) ||
          h.outcome.includes(q)
      )
    : state.history;

  return `
    <section class="card">
      <h2 style="margin-top:0">Task History</h2>
      <div class="controls-row" style="margin-top:0;margin-bottom:12px;">
        <input class="input-grow" type="text" id="inp-history-search" placeholder="Filter history…" value="${escapeHtml(state.historyQuery)}" />
        <button class="btn" id="btn-export-history" ${state.history.length === 0 ? "disabled" : ""}>Export JSON</button>
        <button class="btn btn-danger" id="btn-clear-history" ${state.history.length === 0 ? "disabled" : ""}>Clear History</button>
      </div>
      ${
        filtered.length === 0
          ? `<div class="muted">No matching history entries.</div>`
          : `<div class="list">${filtered
              .map(
                (h) => `
              <div class="list-item">
                <div>
                  <strong>${escapeHtml(h.instruction)}</strong>
                  <div class="muted">${escapeHtml(h.summary)} • ${h.mode} • ${h.steps} steps • ${h.timestamp}</div>
                </div>
                <span class="pill-badge">${h.outcome}</span>
              </div>`
              )
              .join("")}</div>`
      }
    </section>
  `;
}

function renderMemory(): string {
  return `
    <section class="card">
      <h2 style="margin-top:0">Memory Management</h2>
      <p class="muted">Local preferences shared with the backend when connected. Secret/API-key patterns are automatically rejected.</p>
      <div class="form-grid">
        <input type="text" id="inp-mem-scope" placeholder="Scope (e.g. General, Browser)" />
        <input type="text" id="inp-mem-note" placeholder="Preference or context note…" />
        <button class="btn btn-primary" id="btn-add-mem">Add Memory</button>
      </div>
      ${memoryError ? `<div class="error-text">${escapeHtml(memoryError)}</div>` : ""}
      <div class="list" style="margin-top:12px;">
        ${
          state.memories.length === 0
            ? `<div class="muted">No memory items saved.</div>`
            : state.memories
                .map(
                  (m) => `
              <div class="list-item">
                <div><strong>${escapeHtml(m.scope)}</strong><div class="muted">${escapeHtml(m.note)}</div></div>
                <div style="display:flex;gap:6px;">
                  <button class="btn" data-toggle-mem="${m.id}">${m.enabled ? "Disable" : "Enable"}</button>
                  <button class="btn" data-del-mem="${m.id}">Delete</button>
                </div>
              </div>`
                )
                .join("")
        }
      </div>
    </section>
  `;
}

function renderWorkflows(): string {
  return `
    <section class="card">
      <h2 style="margin-top:0">Workflow Library</h2>
      <div class="form-grid">
        <input type="text" id="inp-wf-name" placeholder="Workflow name" />
        <input type="text" id="inp-wf-prompt" placeholder="Instruction prompt" />
        <select id="sel-wf-mode" aria-label="Workflow mode">
          <option value="dry">Dry-run</option>
          <option value="guide">Guide</option>
          <option value="act">Act</option>
        </select>
        <button class="btn btn-primary" id="btn-add-wf">Save Workflow</button>
      </div>
      ${workflowError ? `<div class="error-text">${escapeHtml(workflowError)}</div>` : ""}
      <div class="list" style="margin-top:12px;">
        ${state.workflows
          .map(
            (wf) => `
          <div class="list-item">
            <div>
              <strong>${escapeHtml(wf.name)}</strong>
              <div class="muted">${escapeHtml(wf.description)} (${wf.mode})</div>
            </div>
            <div style="display:flex;gap:6px;">
              <button class="btn" data-run-wf="${wf.id}">Load</button>
              <button class="btn" data-del-wf="${wf.id}">Delete</button>
            </div>
          </div>`
          )
          .join("")}
      </div>
    </section>
  `;
}

function renderDeveloper(): string {
  return `
    <section class="card">
      <h2 style="margin-top:0">Developer Dashboard</h2>
      <p class="muted">Recent validated wire events (latest 100, secrets redacted when enabled).</p>
      <div class="controls-row" style="margin-top:0;margin-bottom:12px;">
        <button class="btn" id="btn-clear-events" ${state.eventLog.length === 0 ? "disabled" : ""}>Clear Log</button>
      </div>
      <div class="list">
        ${
          state.eventLog.length === 0
            ? `<div class="muted">No events yet.</div>`
            : state.eventLog
                .slice(0, 30)
                .map(
                  (ev) =>
                    `<div class="list-item"><span><code>${ev.type}</code> ${escapeHtml(ev.detail)}</span><span class="muted">${ev.ts}</span></div>`
                )
                .join("")
        }
      </div>
    </section>
  `;
}

function renderSettings(): string {
  return `
    <section class="card">
      <h2 style="margin-top:0">Settings, Privacy & Permissions</h2>
      <div class="list">
        <div class="list-item"><span>AI Provider</span><span class="muted">${escapeHtml(state.settings.provider)}</span></div>
        <div class="list-item"><span>Selected Model</span><span class="muted">${escapeHtml(state.settings.model)}</span></div>
        <div class="list-item"><span>API Keys Storage</span><span class="muted">Windows Credential Manager via Rust backend (never stored in frontend)</span></div>
        <div class="list-item"><span>Windows Dictation Privacy</span><span class="muted">WebView2 speech recognition may send audio to Microsoft; voice meter is local-only.</span></div>
        <div class="list-item">
          <span>Log Redaction (mitigates plaintext logging risk)</span>
          <input type="checkbox" id="chk-redact" ${state.settings.logRedactionEnabled ? "checked" : ""} />
        </div>
        <div class="list-item">
          <span>Log Retention (days)</span>
          <select id="sel-retention" aria-label="Log retention days">
            ${[1, 7, 14, 30]
              .map(
                (d) =>
                  `<option value="${d}" ${state.settings.logRetentionDays === d ? "selected" : ""}>${d} day${d === 1 ? "" : "s"}</option>`
              )
              .join("")}
          </select>
        </div>
        <div class="list-item">
          <span>Keep Task History</span>
          <input type="checkbox" id="chk-history" ${state.settings.keepHistory ? "checked" : ""} />
        </div>
        <div class="list-item">
          <span>Pause When User Touches Mouse/Keyboard</span>
          <input type="checkbox" id="chk-pause-input" ${state.settings.pauseOnInput ? "checked" : ""} />
        </div>
        <div class="list-item">
          <span>High Contrast Mode</span>
          <input type="checkbox" id="chk-contrast" ${state.highContrast ? "checked" : ""} />
        </div>
        <div class="list-item">
          <span>Reduced Motion</span>
          <input type="checkbox" id="chk-motion" ${state.settings.reducedMotion ? "checked" : ""} />
        </div>
        <div class="list-item">
          <span>Desktop Notifications on Completion</span>
          <input type="checkbox" id="chk-notify" ${state.settings.notifyOnComplete ? "checked" : ""} />
        </div>
      </div>
    </section>
  `;
}

function render(): void {
  document.documentElement.setAttribute("data-theme", state.theme);
  document.documentElement.setAttribute("data-contrast", state.highContrast ? "high" : "normal");
  document.documentElement.setAttribute("data-reduced-motion", String(state.settings.reducedMotion));

  let body = "";
  switch (state.activeTab) {
    case "assistant":
      body = renderAssistant();
      break;
    case "dashboard":
      body = renderDashboard();
      break;
    case "history":
      body = renderHistory();
      break;
    case "memory":
      body = renderMemory();
      break;
    case "workflows":
      body = renderWorkflows();
      break;
    case "developer":
      body = renderDeveloper();
      break;
    case "settings":
      body = renderSettings();
      break;
  }

  root.innerHTML = `
    <div class="app-shell">
      ${renderTopbar()}
      <div class="layout">
        ${renderSidebar()}
        <main class="content">${body}</main>
      </div>
      ${state.compactPill ? renderFloatingPill() : ""}
    </div>
  `;

  bindEvents();
}

function bindEvents(): void {
  document.getElementById("btn-theme")?.addEventListener("click", () => {
    state = { ...state, theme: state.theme === "dark" ? "light" : "dark" };
    persistAndRender();
  });

  document.getElementById("btn-pill")?.addEventListener("click", () => {
    state = { ...state, compactPill: !state.compactPill };
    render();
  });

  document.getElementById("btn-pill-expand")?.addEventListener("click", () => {
    state = { ...state, compactPill: false, activeTab: "assistant" };
    render();
  });

  document.getElementById("btn-estop")?.addEventListener("click", () => {
    triggerEmergencyStop("Emergency Stop button clicked");
  });

  document.getElementById("btn-pill-estop")?.addEventListener("click", () => {
    triggerEmergencyStop("Floating pill Emergency Stop clicked");
  });

  document.querySelectorAll<HTMLButtonElement>("[data-tab]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state = { ...state, activeTab: btn.dataset["tab"] as WorkspaceTab };
      render();
    });
  });

  document.getElementById("sel-mode")?.addEventListener("change", (e) => {
    const mode = (e.target as HTMLSelectElement).value as RunMode;
    state = { ...state, mode };
    transport.send({ type: "set_mode", mode });
    persistAndRender();
  });

  document.getElementById("btn-run")?.addEventListener("click", () => {
    const input = document.getElementById("inp-instruction") as HTMLInputElement | null;
    const text = input?.value.trim() || "Open Calculator and compute 12 * 7";
    const task = `task-${Date.now()}`;
    state = { ...state, instruction: text };
    transport.send({ type: "start", task, text, mode: state.mode });
  });

  document.getElementById("btn-mic")?.addEventListener("click", async () => {
    if (state.micActive) {
      voiceMeter.stop();
      voiceLevels = [0.25, 0.25, 0.25, 0.25, 0.25];
      state = {
        ...state,
        micActive: false,
        voiceNote: "",
        appState: "idle",
        statusMessage: "Microphone off.",
      };
      render();
      return;
    }

    state = {
      ...state,
      micActive: true,
      appState: "listening",
      voiceNote: "Checking local microphone level (no audio uploaded)…",
      statusMessage: "Listening (local meter only — backend STT not connected)…",
    };
    render();

    await voiceMeter.start(
      (levels) => {
        voiceLevels = levels;
        const bars = document.querySelectorAll<HTMLElement>(".waveform .wave-bar");
        bars.forEach((bar, i) => {
          bar.style.transform = `scaleY(${(0.5 + (levels[i] ?? 0.25) * 2).toFixed(2)})`;
        });
      },
      (reason) => {
        state = { ...state, voiceNote: reason };
        render();
      }
    );
  });

  document.getElementById("btn-pause")?.addEventListener("click", () => {
    if (state.taskId) transport.send({ type: "pause", task: state.taskId });
  });

  document.getElementById("btn-resume")?.addEventListener("click", () => {
    if (state.taskId) transport.send({ type: "resume", task: state.taskId });
  });

  document.getElementById("btn-stop")?.addEventListener("click", () => {
    if (state.taskId) transport.send({ type: "stop", task: state.taskId });
  });

  document.getElementById("chk-seen")?.addEventListener("change", (e) => {
    if (!state.approval) return;
    state = {
      ...state,
      approval: {
        ...state.approval,
        seenDetails: (e.target as HTMLInputElement).checked,
      },
    };
    render();
  });

  document.getElementById("btn-approve")?.addEventListener("click", () => {
    if (!state.approval || !state.taskId || !canApprove(state)) return;
    transport.send({
      type: "approve",
      task: state.taskId,
      id: state.approval.id,
      allow: true,
    });
  });

  document.getElementById("btn-deny")?.addEventListener("click", () => {
    if (!state.approval || !state.taskId) return;
    transport.send({
      type: "approve",
      task: state.taskId,
      id: state.approval.id,
      allow: false,
    });
  });

  document.getElementById("inp-history-search")?.addEventListener("input", (e) => {
    state = { ...state, historyQuery: (e.target as HTMLInputElement).value };
    render();
  });

  document.getElementById("btn-clear-history")?.addEventListener("click", () => {
    state = { ...state, history: [] };
    persistAndRender();
  });

  document.getElementById("btn-export-history")?.addEventListener("click", () => {
    const blob = new Blob([JSON.stringify(state.history, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "ultron-ai-history.json";
    a.click();
    URL.revokeObjectURL(url);
  });

  document.getElementById("btn-add-mem")?.addEventListener("click", () => {
    const scopeEl = document.getElementById("inp-mem-scope") as HTMLInputElement | null;
    const noteEl = document.getElementById("inp-mem-note") as HTMLInputElement | null;
    const scope = scopeEl?.value.trim() || "General";
    const note = noteEl?.value.trim() || "";
    if (!note) {
      memoryError = "Please enter a memory note.";
      render();
      return;
    }
    if (containsPotentialSecret(note)) {
      memoryError = "Blocked: API keys or secrets cannot be stored in Memory.";
      render();
      return;
    }
    memoryError = "";
    state = {
      ...state,
      memories: [{ id: `mem-${Date.now()}`, scope, note, enabled: true }, ...state.memories],
    };
    persistAndRender();
  });

  document.querySelectorAll<HTMLButtonElement>("[data-toggle-mem]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = btn.dataset["toggleMem"];
      state = {
        ...state,
        memories: state.memories.map((m) => (m.id === id ? { ...m, enabled: !m.enabled } : m)),
      };
      persistAndRender();
    });
  });

  document.querySelectorAll<HTMLButtonElement>("[data-del-mem]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = btn.dataset["delMem"];
      state = { ...state, memories: state.memories.filter((m) => m.id !== id) };
      persistAndRender();
    });
  });

  document.getElementById("btn-add-wf")?.addEventListener("click", () => {
    const nameEl = document.getElementById("inp-wf-name") as HTMLInputElement | null;
    const promptEl = document.getElementById("inp-wf-prompt") as HTMLInputElement | null;
    const modeEl = document.getElementById("sel-wf-mode") as HTMLSelectElement | null;
    const name = nameEl?.value.trim() || "";
    const prompt = promptEl?.value.trim() || "";
    const mode = (modeEl?.value as RunMode) || "dry";
    if (!name || !prompt) {
      workflowError = "Please provide both a workflow name and prompt.";
      render();
      return;
    }
    workflowError = "";
    state = {
      ...state,
      workflows: [
        {
          id: `wf-${Date.now()}`,
          name,
          description: prompt,
          mode,
          prompt,
        },
        ...state.workflows,
      ],
    };
    persistAndRender();
  });

  document.querySelectorAll<HTMLButtonElement>("[data-run-wf]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const wf = state.workflows.find((w) => w.id === btn.dataset["runWf"]);
      if (!wf) return;
      state = {
        ...state,
        activeTab: "assistant",
        mode: wf.mode,
        instruction: wf.prompt,
      };
      render();
    });
  });

  document.querySelectorAll<HTMLButtonElement>("[data-del-wf]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = btn.dataset["delWf"];
      state = { ...state, workflows: state.workflows.filter((w) => w.id !== id) };
      persistAndRender();
    });
  });

  document.getElementById("btn-clear-events")?.addEventListener("click", () => {
    state = { ...state, eventLog: [] };
    render();
  });

  document.getElementById("chk-redact")?.addEventListener("change", (e) => {
    state = {
      ...state,
      settings: {
        ...state.settings,
        logRedactionEnabled: (e.target as HTMLInputElement).checked,
      },
    };
    persistAndRender();
  });

  document.getElementById("sel-retention")?.addEventListener("change", (e) => {
    state = {
      ...state,
      settings: {
        ...state.settings,
        logRetentionDays: Number((e.target as HTMLSelectElement).value) || 7,
      },
    };
    persistAndRender();
  });

  document.getElementById("chk-history")?.addEventListener("change", (e) => {
    state = {
      ...state,
      settings: {
        ...state.settings,
        keepHistory: (e.target as HTMLInputElement).checked,
      },
    };
    persistAndRender();
  });

  document.getElementById("chk-pause-input")?.addEventListener("change", (e) => {
    state = {
      ...state,
      settings: {
        ...state.settings,
        pauseOnInput: (e.target as HTMLInputElement).checked,
      },
    };
    persistAndRender();
  });

  document.getElementById("chk-contrast")?.addEventListener("change", (e) => {
    state = { ...state, highContrast: (e.target as HTMLInputElement).checked };
    persistAndRender();
  });

  document.getElementById("chk-motion")?.addEventListener("change", (e) => {
    state = {
      ...state,
      settings: {
        ...state.settings,
        reducedMotion: (e.target as HTMLInputElement).checked,
      },
    };
    persistAndRender();
  });

  document.getElementById("chk-notify")?.addEventListener("change", (e) => {
    const enabled = (e.target as HTMLInputElement).checked;
    state = {
      ...state,
      settings: { ...state.settings, notifyOnComplete: enabled },
    };
    if (enabled && typeof Notification !== "undefined" && Notification.permission === "default") {
      void Notification.requestPermission();
    }
    persistAndRender();
  });
}

render();
