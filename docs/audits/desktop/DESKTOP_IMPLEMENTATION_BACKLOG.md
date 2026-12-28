# Desktop Implementation Backlog (Post-Phase 0)

**Project:** ULTRON AI  
**Phase:** Phase 0 → Phase 1 Proposal (awaiting review)  
**Date:** 2026-12-28

Do **not** begin Phase 1 until the shared architecture and Phase 0 audits are reviewed.

## Phase 1 — Foundation & Shell
- [ ] Agree on `API_CONTRACT.md` and `protocol/fixtures.jsonl` with ChatGPT + Codex.
- [ ] Initialize Tauri v2 + Rust + TypeScript + Vite scaffold adapted from `openSkydive` (Apache-2.0 attribution preserved).
- [ ] Implement Windows lifecycle: single-instance lock, system tray, auto-launch, and global shortcuts.
- [ ] Implement `Esc Esc` emergency stop wired to backend cancellation interface.

## Phase 2 — Core Assistant UI & State Machine
- [ ] Implement all 13 ULTRON AI visual states and original animated orb.
- [ ] Build floating overlay pill/panel with light & dark theme tokens and accessibility support.
- [ ] Add voice interaction UI with real-time waveform and active mic/screen/control indicators.
- [ ] Add text instruction input, `Act` / `Guide` / `Dry-run` modes, and pause/resume/stop controls.
- [ ] Port strict approval dialog (`confirm` with preview/screen-text visibility gate) and screen annotation overlay (`inkView`).

## Phase 3 — Dashboards, Settings & Packaging
- [ ] Build live task execution dashboard and task history view.
- [ ] Build memory management, workflow library, and developer dashboard views.
- [ ] Build Settings: AI model/provider config (Credential Manager), audio/mic, privacy, permissions, and appearance.
- [ ] Configure Windows NSIS installer, CI checks, and 8 GB RAM performance profiling.
