# Security and Privacy Review

**Project:** ULTRON AI  
**Phase:** Phase 0  
**Date:** 2026-12-28

## Verified Strengths in `openSkydive`

1. **Strict CSP (`src-tauri/tauri.conf.json`):**
   - `default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src ipc: http://ipc.localhost; object-src 'none'; base-uri 'none'`
   - Blocks remote scripts, external fetches from the webview, plugins, and base-tag hijacking.
2. **Untrusted Event & Preview Validation (`src/core/protocol.ts`):**
   - `parseEvent()` strictly validates every incoming field type and ignores malformed JSONL lines.
   - `isPreviewDataUrl()` allows only inline base64 JPEG/PNG ≤ 96 KiB (no SVG, no remote URLs, no scripts).
   - `isScreenText()` caps at 8 lines × 80 chars; `isTarget()` caps at 200 chars.
3. **Anti-Clickjacking / Forced-View Approval (`src/core/overlayState.ts`):**
   - `canAllow()` prevents approving picture/command confirmations until all required parts (`picture`, `question`, `screenText`) have been rendered and scrolled into view in the panel.
4. **No Plaintext API Keys in Frontend:**
   - Secrets stored in Windows Credential Manager via `keyring` (`windows-native`).
5. **Emergency Stop (`Esc Esc`):**
   - Native global hook (`esc_esc.rs`) wired to backend cancellation.

## Verified Risks & Gaps from `openSkydive/docs/privacy.md`

1. **Driver Log Exposure (High):** The upstream computer-use driver logs typed text (including passwords/messages) in plaintext to `%USERPROFILE%\.computer-use\logs` with no size limit or UI toggle, even in Private mode. **ULTRON AI requirement:** Coordinate with Codex so ULTRON's backend redacts secrets and provides explicit log retention/disable controls.
2. **Windows Dictation Privacy:** WebView2 speech recognition may send audio to Microsoft servers. **ULTRON AI requirement:** Label cloud vs. local voice clearly and show an active microphone indicator at all times.
3. **MCP / Local Socket Access:** Local loopback sockets (`mcp.json`, `running.json`) inherit Windows user folder ACLs; any local process running as the user can read the token.
4. **Prompt Injection from Screen Content:** `openSkydive` explicitly warns that text on screen/websites is untrusted data. ULTRON AI's UI must visually separate AI reasoning from quoted screen text.
5. **`openai-cua-sample-app` Safety Disclaimer:** Explicitly has **no** OS sandbox and **no** production action-review controls — never run its Python worker directly on a user's personal desktop.
