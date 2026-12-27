# Existing Feature Inventory

**Project:** ULTRON AI  
**Phase:** Phase 0  
**Date:** 2026-12-28

Inventory of features verified in `openSkydive` (`72e0fb1affbb0944f5c43f1f26550bbf0537a46c`) and `openai-cua-sample-app` (`6dd34b40acc1d002696ccd41aaf0a1f2f2be290c`) mapped against ULTRON AI's desktop requirements.

| Feature | openSkydive | openai-cua-sample-app | ULTRON AI Status |
| --- | --- | --- | --- |
| Tauri v2 + Rust desktop shell | Yes (`src-tauri/`) | No (web console only) | Reuse foundation |
| Floating always-on-top overlay / pill / panel | Yes (`overlay_window.rs`, `view.ts`) | No | Reuse & rebrand |
| Animated AI orb / mascot | Yes (`mascotView.ts`, `ring.ts`) | No | Replace with original ULTRON AI orb |
| Screen highlighting & guide annotations | Yes (`inkView.ts`, `aim.ts`, `guide` events) | No | Reuse & extend |
| Act / Background / Dry-run / Guide modes | Yes (`protocol.ts`, `modes.ts`) | No | Reuse |
| Pause / resume / stop / Esc-Esc emergency stop | Yes (`esc_esc.rs`, `controller.ts`) | Stop only (no Esc-Esc) | Reuse & verify backend wiring |
| User approval dialogs (`confirm` w/ preview + screen text) | Yes (`overlayState.ts`, `protocol.ts`) | No (explicitly absent) | Reuse (strong security model) |
| Voice UI & cloud voice settings | Yes (`voice.ts`, `voicePane.ts`, `voice/windows.rs`) | No | Reuse & add real-time waveform |
| Task history drawer | Yes (`historyDrawer.ts`, `history.rs`) | Replay JSON in console | Reuse & expand |
| Per-app notes / memory | Yes (`notesPane.ts`, `notes.rs`) | No | Extend to ULTRON memory UI |
| AI provider & model configuration | Yes (`modelPicker.ts`, `providers.ts`) | `.env` API key only | Reuse |
| System tray icon | Yes (`tauri` feature `tray-icon`) | No | Reuse |
| Global keyboard shortcuts | Yes (`tauri-plugin-global-shortcut`) | No | Reuse |
| Single-instance lock | Yes (`one_copy.rs`, `running.lock`) | No | Reuse |
| Auto-launch at login | Yes (`auto-launch` crate, `login_item.rs`) | No | Reuse |
| OS Credential Manager integration | Yes (`keyring` crate, `windows-native`) | No | Reuse |
| NSIS Windows installer | Yes (`tauri.conf.json`, `docs/building.md`) | No | Reuse & configure signing |
| Workflow library UI | No | No (`labs/catalog.json` only) | New in ULTRON AI |
| Developer dashboard UI | Partial (`doctor.rs`) | Yes (replay timeline) | New in ULTRON AI |
| Light / dark theme toggle | Partial (glass CSS) | N/A | New / extend in ULTRON AI |
| Full 13-state visual machine | Partial (9 `Phase` values) | No | Extend `Phase` to 13 ULTRON states |
| Verification test labs (booking/kanban/paint) | No | Yes (`labs/`) | Reference for QA |
