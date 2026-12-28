//! ULTRON AI native Tauri v2 desktop shell.
//!
//! Adapted in structure from openSkydive (Apache-2.0,
//! commit 72e0fb1affbb0944f5c43f1f26550bbf0537a46c).
//! NOTE: Backend bridge IPC, Credential Manager commands, and global Esc-Esc
//! hook wiring await Codex `API_CONTRACT.md` confirmation and local Rust toolchain.

use tauri::{
    menu::{Menu, MenuItem},
    tray::TrayIconBuilder,
    Manager,
};

#[tauri::command]
fn emergency_stop_ack(reason: String) -> String {
    // Placeholder IPC hook; must be wired to Codex backend cancellation channel.
    format!("Emergency stop acknowledged locally: {reason}")
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_global_shortcut::Builder::new().build())
        .setup(|app| {
            let show = MenuItem::with_id(app, "show", "Open ULTRON AI", true, None::<&str>)?;
            let quit = MenuItem::with_id(app, "quit", "Quit", true, None::<&str>)?;
            let menu = Menu::with_items(app, &[&show, &quit])?;

            TrayIconBuilder::new()
                .menu(&menu)
                .tooltip("ULTRON AI — Desktop Assistant")
                .on_menu_event(|app, event| match event.id().as_ref() {
                    "show" => {
                        if let Some(win) = app.get_webview_window("main") {
                            let _ = win.show();
                            let _ = win.set_focus();
                        }
                    }
                    "quit" => app.exit(0),
                    _ => {}
                })
                .build(app)?;

            Ok(())
        })
        .invoke_handler(tauri::generate_handler![emergency_stop_ack])
        .run(tauri::generate_context!())
        .expect("error while running ULTRON AI desktop application");
}
