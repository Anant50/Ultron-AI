# Blockers and Risks

**Project:** ULTRON AI  
**Phase:** Phase 0  
**Date:** 2026-12-28

## Active Blockers

1. **Shared Coordination Files Missing:** The official `Ultron-AI` repository (`c5ef908`) currently contains only `README.md`. None of `AGENTS.md`, `PROJECT_SPEC.md`, `ARCHITECTURE.md`, `TASK_BOARD.md`, `TEAM_STATUS.md`, `API_CONTRACT.md`, `HANDOFF.md`, `DECISIONS.md`, `BLOCKERS.md`, `CHANGELOG.md`, or `SECURITY.md` exist yet.
2. **Backend API Contract Undefined:** Final event/command schema for ULTRON-specific events (`session_started`, `plan`, `screen_observed`, `verification_completed`) must be agreed upon with ChatGPT + Codex before Phase 1 integration.

## Technical Risks

| Risk | Severity | Mitigation |
| --- | --- | --- |
| Upstream driver logs typed secrets in plaintext (`~/.computer-use/logs`) | High | Require backend redaction & retention controls with Codex |
| Windows WebView2 speech recognition sends audio to Microsoft | Medium | Clearly disclose in UI; offer typed/local voice options |
| Unsigned Windows `.exe` triggers SmartScreen / Smart App Control | Medium | Document dev-build warnings; evaluate signing before public release |
| Memory growth if secondary dashboards stay resident on 8 GB RAM | Medium | Lazy-load/destroy secondary windows when closed |
| `openSkydive` Windows build not yet compiled locally | Low | Validate toolchain (`rustc`, `cargo`, WebView2, NSIS) at start of Phase 1 |
