# Source Code Map

**Project:** ULTRON AI  
**Phase:** Phase 0  
**Date:** 2026-12-28

## 1. Official ULTRON AI Repository (`Ultron-AI-Antigravity`)

Currently initialized on branch `dev/desktop-experience` at commit `c5ef908`:
- `README.md` — Project overview, team split, upstream references, and objectives.
- `docs/audits/desktop/` — Phase 0 desktop audit reports (added in this phase).

Shared coordination files (`AGENTS.md`, `PROJECT_SPEC.md`, `ARCHITECTURE.md`, `TASK_BOARD.md`, `TEAM_STATUS.md`, `API_CONTRACT.md`, `HANDOFF.md`, `DECISIONS.md`, `BLOCKERS.md`, `CHANGELOG.md`, `SECURITY.md`) are **not yet present** in the repository (tracked as a blocker).

## 2. `openSkydive` Reference (`72e0fb1affbb0944f5c43f1f26550bbf0537a46c`)

### Frontend (`src/`)
| Directory / File | Purpose |
| --- | --- |
| `src/main.ts` | Application entry point |
| `src/core/protocol.ts` | JSONL wire contract (`AgentEvent`, `AgentCommand`, `parseEvent`, `serializeCommand`, preview/screenText validators) |
| `src/core/overlayState.ts` | Complete UI state machine (`Phase`, `OverlayState`, `ConfirmRequest`, `GuideMark`, `LiveVoice`, `Sharing`, `TaskModel`, `UiAction`) |
| `src/core/providers.ts`, `modelRef.ts`, `keyTrouble.ts` | AI provider metadata, model references, and API key diagnostics |
| `src/core/shortcuts.ts`, `shortcutRouter.ts`, `remoteRouter.ts` | Global keyboard shortcuts and remote event routing |
| `src/core/windowEffects.ts`, `ring.ts`, `said.ts`, `intent.ts` | Window visual effects, orb/ring state, localization codes, and voice intent helpers |
| `src/transport/` | `transport.ts`, `tauriTransport.ts`, `tauriShell.ts`, `tauriVoiceSetup.ts`, `fakeTransport.ts`, `fakeHistory.ts` |
| `src/ui/` | Floating bar/pill/panel (`view.ts`, `controller.ts`, `barDrag.ts`, `barRoom.ts`, `barSizer.ts`), mascot/orb (`mascotView.ts`), ink/annotations (`inkView.ts`, `aim.ts`), voice UI (`voice.ts`, `voiceSound.ts`, `voiceChecklist.ts`, `talk.ts`, `talkLine.ts`, `micOff.ts`, `speechConnection.ts`), history (`historyDrawer.ts`), modes (`modes.ts`, `chips.ts`), icons (`icons.ts`) |
| `src/settings/` | Settings view (`settingsView.ts`), model picker (`modelPicker.ts`, `savedModels.ts`), voice pane (`voicePane.ts`), app notes (`notesPane.ts`), task modes (`taskModes.ts`), ChatGPT sign-in (`chatgptSignIn.ts`), Tauri API adapter (`tauriSettingsApi.ts`) |
| `src/welcome/` | Onboarding flow (`welcomeView.ts`, `connectPage.ts`, `permissionsPage.ts`, `providerList.ts`) |
| `src/i18n/` | Localization (`en.json`, `zh-CN.json`, `index.ts`, `locales.json`, `untranslated.json`) |
| `src/styles/glass.css` | Glassmorphism stylesheet |

### Rust / Tauri Core (`src-tauri/src/`)
| File | Purpose |
| --- | --- |
| `main.rs`, `lib.rs`, `app.rs` | Tauri bootstrap, app lifecycle, and module wiring |
| `overlay_window.rs`, `bar_spot.rs`, `glass.rs`, `layout.rs` | Transparent always-on-top overlay window, Windows glass compositor, saved spot |
| `agent.rs`, `backend.rs`, `brain.rs`, `job.rs`, `live_task.rs` | Bridge process lifecycle, job management, live task state |
| `esc_esc.rs`, `shortcuts.rs`, `key_hold.rs`, `hands.rs`, `pointer.rs`, `focus.rs` | Emergency stop (`Esc Esc`), global shortcuts, click-through/hands-off handling |
| `voice/mod.rs`, `voice/windows.rs`, `voice/macos.rs`, `voice/duplex.rs`, `voice/frames.rs` | Native audio capture/playback (WASAPI + Voice Capture DSP on Windows) |
| `settings.rs`, `keys.rs`, `providers.rs`, `chatgpt.rs`, `history.rs`, `notes.rs`, `remembered.rs` | Persistence, Credential Manager/keychain, task history, per-app notes |
| `permissions.rs`, `running_apps.rs`, `programs.rs`, `one_copy.rs`, `login_item.rs`, `update.rs`, `doctor.rs`, `mcp_mode.rs`, `remote.rs` | OS permissions, single-instance lock, auto-launch, updater, setup diagnostics, MCP socket |

### Docs & Protocol
- `protocol/fixtures.jsonl`, `protocol/voice_intent_tool.json` — Contract fixtures.
- `docs/` — 18 guides including `architecture.md`, `privacy.md`, `building.md`, `live-voice.md`, `models.md`, `private-mode.md`, `local-model.md`, `mcp.md`, `setup-check.md`.

## 3. `openai-cua-sample-app` Reference (`6dd34b40acc1d002696ccd41aaf0a1f2f2be290c`)

| Directory | Purpose |
| --- | --- |
| `console/` | Shared web console for launching runs and viewing replay timelines |
| `contracts/` | Shared request, event, and replay TypeScript types |
| `javascript-app/` | Node.js/TypeScript Responses API agent loop + Playwright worker |
| `python-app/` | Python Responses API agent loop + PyAutoGUI worker |
| `labs/` | Test scenarios: `kanban-lab-template`, `paint-lab-template`, `booking-lab-template`, `catalog.json` |
| `scripts/launch.mjs` | Local launcher for console + selected runner |
