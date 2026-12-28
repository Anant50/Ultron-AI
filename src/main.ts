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
import { MockTransport } from "./transport/mockTransport";

let state: DesktopState = createInitialState();
const transport = new MockTransport();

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
  render();
});

transport.start();

function triggerEmergencyStop(reason: string): void {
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
          ? `<p style="color: var(--danger)">Preview image rejected by security validator. Approval disabled.</p>`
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
            <span class="wave-bar"></span>
            <span class="wave-bar"></span>
            <span class="wave-bar"></span>
            <span class="wave-bar"></span>
            <span class="wave-bar"></span>
          </div>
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
  return `
    <section class="card">
      <h2 style="margin-top:0">Live Task Execution Dashboard</h2>
      <div class="list">
        <div class="list-item"><span>Session ID</span><code>${escapeHtml(state.sessionId ?? "none")}</code></div>
        <div class="list-item"><span>Current State</span><strong>${STATE_LABELS[state.appState]}</strong></div>
        <div class="list-item"><span>Mode</span><code>${state.mode}</code></div>
        <div class="list-item"><span>Observed App</span><span>${escapeHtml(state.observedApp ?? "None")}</span></div>
        <div class="list-item"><span>Backend Connection</span><span>${state.mockMode ? "Mock Transport (isolated frontend)" : "Live Backend"}</span></div>
      </div>
    </section>
  `;
}

function renderHistory(): string {
  return `
    <section class="card">
      <h2 style="margin-top:0">Task History</h2>
      ${
        state.history.length === 0
          ? `<div class="muted">No completed tasks yet.</div>`
          : `<div class="list">${state.history
              .map(
                (h) => `
              <div class="list-item">
                <div>
                  <strong>${escapeHtml(h.instruction)}</strong>
                  <div class="muted">${escapeHtml(h.summary)} • ${h.steps} steps • ${h.timestamp}</div>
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
      <p class="muted">Local preferences shared with the backend when connected. Never stores API keys.</p>
      <div class="list">
        ${state.memories
          .map(
            (m) => `
          <div class="list-item">
            <div><strong>${escapeHtml(m.scope)}</strong><div class="muted">${escapeHtml(m.note)}</div></div>
            <span class="pill-badge">${m.enabled ? "Enabled" : "Off"}</span>
          </div>`
          )
          .join("")}
      </div>
    </section>
  `;
}

function renderWorkflows(): string {
  return `
    <section class="card">
      <h2 style="margin-top:0">Workflow Library</h2>
      <div class="list">
        ${state.workflows
          .map(
            (wf) => `
          <div class="list-item">
            <div>
              <strong>${escapeHtml(wf.name)}</strong>
              <div class="muted">${escapeHtml(wf.description)}</div>
            </div>
            <button class="btn" data-run-wf="${wf.id}">Load</button>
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
      <p class="muted">Recent validated wire events (latest 100, secrets never logged).</p>
      <div class="list">
        ${
          state.eventLog.length === 0
            ? `<div class="muted">No events yet.</div>`
            : state.eventLog
                .slice(0, 20)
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
      <h2 style="margin-top:0">Settings & Privacy</h2>
      <div class="list">
        <div class="list-item"><span>AI Provider</span><span class="muted">${escapeHtml(state.settings.provider)}</span></div>
        <div class="list-item"><span>Selected Model</span><span class="muted">${escapeHtml(state.settings.model)}</span></div>
        <div class="list-item"><span>API Keys Storage</span><span class="muted">Windows Credential Manager (never in frontend)</span></div>
        <div class="list-item">
          <span>Log Redaction (mitigates plaintext logging risk)</span>
          <input type="checkbox" id="chk-redact" ${state.settings.logRedactionEnabled ? "checked" : ""} />
        </div>
        <div class="list-item">
          <span>Keep Task History</span>
          <input type="checkbox" id="chk-history" ${state.settings.keepHistory ? "checked" : ""} />
        </div>
        <div class="list-item">
          <span>Pause When User Touches Mouse/Keyboard</span>
          <input type="checkbox" id="chk-pause-input" ${state.settings.pauseOnInput ? "checked" : ""} />
        </div>
      </div>
    </section>
  `;
}

function render(): void {
  document.documentElement.setAttribute("data-theme", state.theme);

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
    </div>
  `;

  bindEvents();
}

function bindEvents(): void {
  document.getElementById("btn-theme")?.addEventListener("click", () => {
    state = { ...state, theme: state.theme === "dark" ? "light" : "dark" };
    render();
  });

  document.getElementById("btn-estop")?.addEventListener("click", () => {
    triggerEmergencyStop("Emergency Stop button clicked");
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
  });

  document.getElementById("btn-run")?.addEventListener("click", () => {
    const input = document.getElementById("inp-instruction") as HTMLInputElement | null;
    const text = input?.value.trim() || "Open Calculator and compute 12 * 7";
    const task = `task-${Date.now()}`;
    state = { ...state, instruction: text };
    transport.send({ type: "start", task, text, mode: state.mode });
  });

  document.getElementById("btn-mic")?.addEventListener("click", () => {
    const nextMic = !state.micActive;
    state = {
      ...state,
      micActive: nextMic,
      appState: nextMic ? "listening" : "idle",
      statusMessage: nextMic
        ? "Listening (mock UI indicator — no audio leaves device)…"
        : "Microphone off.",
    };
    render();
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

  document.getElementById("chk-redact")?.addEventListener("change", (e) => {
    state = {
      ...state,
      settings: {
        ...state.settings,
        logRedactionEnabled: (e.target as HTMLInputElement).checked,
      },
    };
  });

  document.getElementById("chk-history")?.addEventListener("change", (e) => {
    state = {
      ...state,
      settings: {
        ...state.settings,
        keepHistory: (e.target as HTMLInputElement).checked,
      },
    };
  });

  document.getElementById("chk-pause-input")?.addEventListener("change", (e) => {
    state = {
      ...state,
      settings: {
        ...state.settings,
        pauseOnInput: (e.target as HTMLInputElement).checked,
      },
    };
  });
}

render();
