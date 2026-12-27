# Desktop Architecture Audit

**Project:** ULTRON AI  
**Owner:** Google Antigravity (Desktop Application, Frontend & Native OS Integration)  
**Branch:** `dev/desktop-experience`  
**Phase:** Phase 0 — Repository Analysis and Architecture Planning  
**Date:** 2026-12-28

## Upstream Reference Snapshots

| Repository | URL | Commit Hash | License |
| --- | --- | --- | --- |
| Primary desktop foundation: `openSkydive` | `https://github.com/ThinkFlowLab/openSkydive.git` | `72e0fb1affbb0944f5c43f1f26550bbf0537a46c` | Apache-2.0 |
| Secondary reference: `openai-cua-sample-app` | `https://github.com/openai/openai-cua-sample-app.git` | `6dd34b40acc1d002696ccd41aaf0a1f2f2be290c` | MIT |

Both repositories were cloned into `_reference/` outside the `Ultron-AI-Antigravity` source tree.

## Executive Summary (Verified Findings)

1. **`openSkydive` (`v0.3.3`) is a production-grade Tauri v2 + Rust + TypeScript desktop overlay.** It is an ideal primary desktop foundation for ULTRON AI:
   - Lightweight vanilla TypeScript + Vite frontend (`package.json` has only `@tauri-apps/api` and `@tauri-apps/plugin-global-shortcut` as runtime dependencies — zero heavy UI framework overhead).
   - Native Rust/Tauri v2 shell (`src-tauri/Cargo.toml`) with existing Windows x64 support (`windows-sys 0.101`, `windows 0.62`, WASAPI + Voice Capture DSP in `src-tauri/src/voice/windows.rs`, glass compositor in `src-tauri/src/glass.rs`, NSIS installer hooks in `src-tauri/windows/installer-hooks.nsh`).
   - Strict newline-delimited JSON protocol (`src/core/protocol.ts` + `protocol/fixtures.jsonl`) between the overlay, Rust core, and Python bridge.
2. **`openai-cua-sample-app` is a web-based CUA reference loop (not a native desktop shell).** It contains:
   - `javascript-app/`: TypeScript Responses API loop with Playwright browser control.
   - `python-app/`: Python Responses API loop with PyAutoGUI desktop control.
   - `console/` and `contracts/`: Shared web console and event/replay contract types.
   - `labs/`: Fake booking, kanban, and paint test environments.
   - Useful for Codex's backend execution engine, replay trace design, and verification labs; **not** suitable as a replacement for ULTRON AI's Tauri desktop shell.

## openSkydive High-Level Architecture (Verified)

```mermaid
flowchart LR
    UI["TypeScript Overlay (src/)"] <-->|Tauri IPC| Core["Rust / Tauri v2 Core (src-tauri/src/)"]
    Core <-->|JSONL stdio| Bridge["Python Bridge (bridge/)"]
    Bridge <-->|computer_use tool| Driver["OS Driver (Windows / macOS / Linux)"]
    Bridge <-->|HTTPS / WebSocket| Models["LLM / Voice Providers"]
```

- **Cascaded streaming (default):** Speech → text → brain model → action loop. Works with OpenRouter, Anthropic, OpenAI, Google, DeepSeek, Ollama, LM Studio, or custom servers.
- **End-to-end streaming (experimental):** Single Gemini Live session handles voice and desktop action selection (not available in Private mode or Linux).
- **Local modes:** Supports `Act`, `Background` (wire: `mode: "act", background: true`), `Dry` (dry-run), and `Guide` (on-screen highlighting/annotations).

## Recommended Desktop Strategy for ULTRON AI

1. **Adopt `openSkydive`'s Tauri v2 + Rust + vanilla TypeScript architecture** as the desktop shell rather than introducing Electron or heavy React/Next.js bundles, directly honoring the **8 GB RAM / no dedicated GPU** constraint.
2. **Rebrand and extend cleanly** — remove ThinkFlowLab/openSkydive branding and proprietary assets, introduce ULTRON AI's original orb, theme tokens, state machine, and dashboard views while preserving Apache-2.0 attribution.
3. **Keep backend ownership strictly separated** — do not copy `openai-cua-sample-app`'s Python/Playwright loops or `openSkydive`'s `bridge/` internals into the desktop layer. Communicate strictly over the agreed versioned protocol negotiated with ChatGPT + Codex in `API_CONTRACT.md`.
4. **Leverage `openai-cua-sample-app/labs/`** only as optional QA/testing scenarios for task verification and replay inspection.

## Verified vs. Assumed

- **Verified:** Repository layouts, commit hashes, `package.json`, `Cargo.toml`, `tauri.conf.json`, `protocol.ts`, `overlayState.ts`, `docs/architecture.md`, `docs/privacy.md`, `docs/building.md`.
- **Not yet verified (Phase 1):** Full Windows build compilation (`scripts/build-exe.ps1`), runtime RAM/CPU profiling on 8 GB Windows hardware, and live bridge integration with Codex's backend.
