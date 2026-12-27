# Reusable Components

**Project:** ULTRON AI  
**Phase:** Phase 0  
**Date:** 2026-12-28

## Reuse Directly (with Rebranding & Apache-2.0 Attribution)

From `openSkydive` (`72e0fb1affbb0944f5c43f1f26550bbf0537a46c`):

1. **`src-tauri/src/overlay_window.rs`, `bar_spot.rs`, `glass.rs`** — Native transparent overlay, DPI-aware saved positioning, and Windows compositor glass effects.
2. **`src-tauri/src/esc_esc.rs`, `shortcuts.rs`, `key_hold.rs`, `hands.rs`** — Emergency stop (`Esc Esc`), global hotkey registration, and click-through mouse sharing while the agent acts.
3. **`src-tauri/src/voice/windows.rs`, `voice/duplex.rs`, `voice/frames.rs`** — WASAPI playback + Voice Capture DSP echo-cancelled recording on Windows without external audio drivers.
4. **`src-tauri/src/keys.rs`, `one_copy.rs`, `login_item.rs`, `update.rs`** — Windows Credential Manager (`keyring`), single-instance lock, HKCU startup toggle, and signed Tauri updater.
5. **`src/core/protocol.ts`** — Strict JSONL validator (`parseEvent`, `isPreviewDataUrl`, `isScreenText`, `isTarget`) that protects the UI against malformed or malicious payloads.
6. **`src/core/overlayState.ts`** — Pure, testable state reducer with `canAllow` visibility checks ensuring users must actually view an approval's picture/command before approving.
7. **`src/transport/transport.ts` & `fakeTransport.ts`** — Clean transport abstraction allowing isolated frontend development with clearly labeled mock events.
8. **`src/ui/inkView.ts`, `aim.ts`, `barDrag.ts`, `barSizer.ts`** — On-screen guide annotations and smooth overlay dragging/resizing.

## Adapt / Rebuild for ULTRON AI

- **`src/ui/mascotView.ts`** → Replace with an original, lightweight SVG/CSS animated **ULTRON AI orb** covering all 13 required states.
- **`src/styles/glass.css`** → Replace with ULTRON AI design tokens supporting **light and dark themes**, high contrast, and reduced-motion accessibility.
- **`src/settings/`** → Extend into full ULTRON AI Settings (privacy indicators, permissions, audio device selection, developer diagnostics).
- **New UI Modules** → Real-time voice waveform, live task execution dashboard, workflow library, memory management view, and developer dashboard.

## Do Not Reuse in Desktop Layer

- `openSkydive/bridge/` — Backend agent logic; Codex owns ULTRON AI's core intelligence backend.
- `openSkydive/brand/`, `assets/`, `public/` — Original branding/assets must not be copied as ULTRON AI's identity.
- `openai-cua-sample-app/javascript-app/` & `python-app/` — Backend CUA loops; reference material for Codex only.
