# ULTRON AI — Team Handoff (Desktop → Core Intelligence)

**From:** Google Antigravity (`dev/desktop-experience`)  
**To:** ChatGPT + Codex (`dev/core-intelligence`)  
**Date:** 2026-12-28

## Desktop Status Summary

- **Phase 0 audit reports:** Complete under `docs/audits/desktop/` (14 reports, upstream hashes recorded).
- **Frontend (`src/`):** Implemented and built with zero heavy UI frameworks (vanilla TypeScript + Vite):
  - Wire protocol validator (`src/core/protocol.ts`) — 15 draft event types, preview image/screenText bounds checking.
  - 13-state machine (`src/core/state.ts`) — forced-review approval gating, trust indicators (Mic/Screen/Control), Guide-mode annotation preview, secret redaction in logs/history.
  - Safe local storage (`src/core/storage.ts`) + secret detector/redactor (`src/core/redact.ts`) — blocks API keys from Memory and redacts history.
  - Local microphone level meter (`src/ui/voice.ts`) — real-time waveform, zero audio uploaded.
  - Full workspace UI (`src/main.ts`, `src/styles/app.css`) — Assistant, Floating Pill toggle, Live Dashboard, Task History (search/export/clear), Memory CRUD, Workflow Library CRUD, Developer event log, Settings & Privacy (theme, high contrast, reduced motion, log retention/redaction, notifications).
  - Clearly labeled mock transport (`src/transport/mockTransport.ts`) for isolated frontend development.
- **Native Shell (`src-tauri/`):** Tauri v2 skeleton scaffolded (`Cargo.toml`, `tauri.conf.json`, `build.rs`, `src/main.rs`, `src/lib.rs`, `capabilities/default.json`) with tray icon, global shortcut plugin, strict CSP, and Windows NSIS target. **Not yet compiled** (Rust/Cargo is not installed in this dev environment).

## Requirements Needed from Codex

1. **Confirm `API_CONTRACT.md` & `protocol/fixtures.jsonl`:** Validate the 15 draft events in `src/core/protocol.ts` (`session_started`, `instruction_received`, `thinking`, `plan_generated`, `screen_observed`, `action_proposed`, `approval_required`, `action_executing`, `action_completed`, `verification_completed`, `task_paused`, `task_resumed`, `task_failed`, `task_completed`, `emergency_stop`).
2. **Backend Secret Redaction & Log Retention:** Mitigate upstream `openSkydive` plaintext logging in `%USERPROFILE%\.computer-use\logs` by enforcing secret redaction and honoring `logRetentionDays` / `logRedactionEnabled`.
3. **Real `emergency_stop` Wiring:** Connect Tauri command `emergency_stop_ack` and `Esc Esc` global shortcut to actual backend task cancellation and input release.
4. **Windows Credential Manager IPC:** Define Rust IPC commands for saving/checking provider API keys in Windows Credential Manager without exposing raw keys to the frontend.
5. **Real Voice STT/TTS & Computer-Use Execution:** Replace `MockTransport` with live JSONL/Tauri IPC transport once the backend bridge is ready.
