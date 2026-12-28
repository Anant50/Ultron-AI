# Dependency Analysis

**Project:** ULTRON AI  
**Phase:** Phase 0  
**Date:** 2026-12-28

## `openSkydive` Frontend (`package.json`)

| Package | Version | Role | Assessment |
| --- | --- | --- | --- |
| `@tauri-apps/api` | `^2.13.0` | Tauri IPC bridge | Keep |
| `@tauri-apps/plugin-global-shortcut` | `^2.4.1` | Global hotkeys | Keep |
| `@tauri-apps/cli` (dev) | `^2.13.1` | Desktop build/dev CLI | Keep |
| `typescript` (dev) | `^7.0.2` | Type checking | Keep |
| `vite` (dev) | `^8.4.4` | Bundler & dev server | Keep |
| `vitest` (dev) | `^5.1.2` | Unit testing | Keep |
| `jsdom` (dev) | `^31.3.0` | DOM testing | Keep |

**Key takeaway:** Zero heavy runtime UI frameworks (no React/Vue/Angular/Electron), giving fast startup and minimal memory footprint on 8 GB RAM machines.

## `openSkydive` Rust Core (`src-tauri/Cargo.toml`)

| Crate | Version | Role |
| --- | --- | --- |
| `tauri` | `2` (`tray-icon`, `unstable`) | App shell & system tray |
| `tauri-plugin-global-shortcut` | `2` | Native global hotkeys |
| `tauri-plugin-updater` | `2.14` | Signed in-app updates |
| `auto-launch` | `0.6` | Start at login |
| `serde` / `serde_json` | `1` | Protocol serialization |
| `base64` | `0.21` | Inline preview / PCM audio |
| `thiserror` | `2` | Error types |
| `getrandom` | `0.4` | Token generation |
| `dirs` | `7` | OS app data directories |
| `keyring` | `3` (`windows-native`) | Credential Manager |
| `windows-sys` | `0.101` | Win32 APIs |
| `windows` / `windows-core` / `windows-numerics` | `0.62` / `0.3` | WASAPI, DSP, DWM composition |

## `openai-cua-sample-app` (`package.json`)

Uses `pnpm 10.26.0`, Node `22.20.0`, Playwright, Next.js/React (console), ESLint 9, Vitest 3.2.7, and Python 3.12 via `uv`. **Do not pull Next.js, React, or Playwright into the ULTRON AI desktop frontend bundle.**
