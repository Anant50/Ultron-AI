# Windows Compatibility Report

**Project:** ULTRON AI  
**Target OS:** Windows x64  
**Phase:** Phase 0  
**Date:** 2026-12-28

## Verified Windows Support in `openSkydive`

1. **Tauri v2 + WebView2:** Uses the native Windows WebView2 runtime (`EBWebView`, ~30 MB disk cache in `%LOCALAPPDATA%`), keeping baseline RAM far lower than Electron.
2. **Win32 APIs (`windows-sys 0.101`, `windows 0.62`):**
   - `Win32_UI_WindowsAndMessaging`, `Win32_Graphics_Dwm`, `UI_Composition_Desktop` for overlay windowing and glass composition (`src-tauri/src/glass.rs`, `overlay_window.rs`).
   - `Win32_Media_Audio`, `Win32_Media_DxMediaObjects` for WASAPI playback and Voice Capture DSP echo cancellation (`src-tauri/src/voice/windows.rs`).
   - `Win32_System_JobObjects`, `Win32_System_Threading`, `Win32_System_Diagnostics_ToolHelp` for clean bridge subprocess lifecycle and crash cleanup.
   - `Win32_System_Registry` for HKCU Run startup entries (`login_item.rs`) and reading user/system env vars.
3. **Credential Storage:** `keyring 3` with `windows-native` feature stores secrets in Windows Credential Manager (never plaintext files).
4. **Windows Installer:** NSIS setup `.exe` configured in `src-tauri/tauri.conf.json` (`bundle.windows.nsis.installerHooks = "windows/installer-hooks.nsh"`). Build script documented as `scripts\build-exe.ps1`.
5. **Screen Capture & Permissions:** On Windows, screen reading, clicking, and typing do not require macOS-style Accessibility/Screen Recording TCC prompts. Microphone access depends on Windows Settings → Privacy & security → Microphone → "Let desktop apps access your microphone".

## Windows-Specific Caveats to Handle in ULTRON AI

- **SmartScreen / Smart App Control:** Unsigned `.exe` installers trigger Windows warnings; code signing requires a certificate or clear user guidance for dev builds.
- **Yellow capture border:** `Windows.Graphics.Capture` draws a yellow border while active — which actually reinforces ULTRON AI's privacy/visibility requirement.
- **Voice dictation:** WebView2 speech recognition on Windows may route audio to Microsoft servers; ULTRON AI should clearly disclose this in the UI and offer typed input / local-only alternatives.
- **File permissions:** `%APPDATA%` files inherit user folder ACLs rather than POSIX `0600` modes; never store API keys there.
