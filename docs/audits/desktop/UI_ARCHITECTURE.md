# UI Architecture

**Project:** ULTRON AI  
**Phase:** Phase 0  
**Date:** 2026-12-28

## Design Principles

- **Lightweight & OS-native:** Vanilla TypeScript + Vite + CSS custom properties (no heavy SPA framework).
- **Original ULTRON AI identity:** Futuristic, calm, minimal floating assistant — zero OpenAI/Skydive/ThinkFlowLab branding.
- **Always-visible trust signals:** Persistent indicators when observing the screen, recording audio, or controlling input.
- **Themes & Accessibility:** Full light and dark theme tokens, WCAG AA contrast, keyboard navigation, and `prefers-reduced-motion` support.

## Required 13 Application States

| State | Visual Indicator (Orb + Label) | Mapped from `openSkydive` `Phase` |
| --- | --- | --- |
| Idle | Soft calm pulse | `idle` |
| Listening | Active waveform + mic badge | `prompt` (mic active) |
| Understanding | Inward ripple | (new sub-state) |
| Thinking | Slow orbital rotation | `thinking` |
| Planning | Stepped ring segments | (new sub-state) |
| Observing | Eye/scan ring + screen badge | (new sub-state) |
| Acting | Energetic accent pulse + control badge | `working` |
| Waiting for approval | Amber highlight + expanded confirm card | `confirm` |
| Verifying | Check-arc sweep | (new sub-state) |
| Paused | Static dimmed ring + resume action | `paused` |
| Completed | Brief emerald settle | `done` |
| Failed | Red ring + recovery/detail link | `failed` |
| Stopped | Muted neutral reset | `stopped` |

## Surface Layout

1. **Floating Orb / Pill** — Compact always-on-top indicator showing current state, active badges (Mic / Screen / Control), and emergency stop trigger.
2. **Expanded Command Panel** — Voice waveform, text instruction input, mode selector (`Act` / `Guide` / `Dry-run`), approval dialog, and live step feed.
3. **Full Workspace Window** (opened on demand to save RAM) — Live task execution dashboard, Task History, Memory Management, Workflow Library, Developer Dashboard, and Settings (Models, API Providers, Audio, Privacy, Permissions, Appearance).
