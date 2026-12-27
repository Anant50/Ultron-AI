# Desktop Testing Strategy

**Project:** ULTRON AI  
**Phase:** Phase 0  
**Date:** 2026-12-28

## 1. Unit & State-Machine Tests (`vitest` + `jsdom`)

- Test all 13 UI states and legal/illegal transitions.
- Port `openSkydive`'s `protocol.ts` and `overlayState.ts` test patterns against ULTRON's agreed `protocol/fixtures.jsonl`.
- Verify `canAllow()` blocks approval until confirmation preview and screen text are visible.
- Verify emergency stop resets UI and dispatches real cancellation command.

## 2. Rust / Tauri Core Tests (`cargo test`)

- Test JSONL framing, single-instance lock (`one_copy.rs`), Credential Manager mocking, global shortcut registration, and Windows overlay lifecycle.

## 3. Security & Privacy Tests

- Verify malformed event payloads, oversized images, SVG/JS data URLs, and invalid URLs are rejected by `parseEvent()`.
- Verify zero API keys exist in frontend source, dist bundle, or logs.
- Verify CSP blocks unauthorized external connections.

## 4. Integration & End-to-End Tests (Windows x64)

- Isolated mock-transport UI checks (`fakeTransport.ts`, clearly labeled).
- Live integration checks with Codex's backend on sample tasks (e.g., Calculator and `openai-cua-sample-app/labs/` templates).
- Installer test: clean install, launch, settings persistence, upgrade, and clean uninstall on Windows x64.
