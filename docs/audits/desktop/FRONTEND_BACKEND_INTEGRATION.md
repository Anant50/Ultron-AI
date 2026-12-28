# Frontend–Backend Integration Strategy

**Project:** ULTRON AI  
**Phase:** Phase 0  
**Date:** 2026-12-28

## Existing Protocol Foundation (`openSkydive/src/core/protocol.ts`)

`openSkydive` uses newline-delimited JSON (`JSONL`) over stdio between the Rust/Tauri core and the Python bridge, with `protocol/fixtures.jsonl` as the single source of truth for contract tests.

## Mapping Required ULTRON AI Events

| ULTRON AI Required Event | Closest `openSkydive` Event | Integration Note |
| --- | --- | --- |
| Session started | (new) | Add `session_started` with protocol version |
| User instruction received | `heard` / `voice_request` | Reuse or add unified `instruction_received` |
| Agent thinking | `thinking` | Reuse |
| Plan generated | (new) | Add structured `plan` event with step list |
| Screen observed | (new / implicit) | Add `screen_observed` indicator event |
| Action proposed | `step` (dry) / `confirm` | Reuse & add structured action payload |
| Approval required | `confirm` | Reuse (`preview`, `screen_text`, `target`, `whole`) |
| Action executing | `step` / `keys` / `pointer` | Reuse |
| Action completed | `step` completion | Add explicit `action_completed` or status field |
| Verification completed | (new) | Add `verification_completed` with pass/fail |
| Task paused | `paused` | Reuse |
| Task resumed | `resumed` | Reuse |
| Task failed | `failed` | Reuse |
| Task completed | `done` | Reuse |
| Emergency stop | `stopped` | Reuse; must trigger real backend cancellation |

## Mock Development Policy

- Isolate all mock events inside `src/transport/fakeTransport.ts` (following `openSkydive`'s pattern).
- Display a persistent **"MOCK / DEMO MODE"** badge whenever `fakeTransport` is active.
- Do not modify `API_CONTRACT.md` without coordinating with ChatGPT + Codex.
