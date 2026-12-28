# Performance Optimization Plan

**Project:** ULTRON AI  
**Target Hardware:** Windows x64, 8 GB RAM, no dedicated GPU assumed  
**Phase:** Phase 0  
**Date:** 2026-12-28

## Architectural Choices for Low Footprint

1. **Tauri v2 + WebView2 (not Electron):** Avoids bundling Chromium + Node.js (~150–300 MB RAM savings at idle).
2. **Vanilla TypeScript + Vite (not React/Next.js):** Keeps JS bundle minimal and avoids virtual-DOM diffing overhead on live step/waveform updates.
3. **Lazy Secondary Windows:** Keep the full Settings / History / Workflow / Developer Dashboard closed (destroyed or unloaded) when not in use; only the lightweight floating pill stays resident.
4. **GPU-Friendly Animations:** Animate only `transform` and `opacity` on the ULTRON AI orb and voice waveform; pause animations automatically when hidden, minimized, or when `prefers-reduced-motion` is enabled.
5. **Bounded Buffers:** Cap in-memory task history list view (e.g. latest 200 entries, matching `openSkydive`) and preview images (≤ 96 KiB inline data URL).

## Phase 1 Verification Targets (To Be Measured)

- Idle RAM footprint (overlay + tray + WebView2).
- Idle CPU usage (< 1% when no task/audio is active).
- Cold startup time to interactive orb.
- Emergency stop (`Esc Esc`) end-to-end latency.
