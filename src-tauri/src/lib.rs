mod keepers;
#[cfg(target_os = "macos")]
mod mac_menu;
#[cfg(any(windows, test))]
mod writing_menu;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
  #[allow(unused_mut)]
  let mut context = tauri::generate_context!();
  // On Windows a trackpad pinch only reaches the page with this on. main.js keeps it from zooming the whole window.
  // On the Mac and Linux it would add zoom keys of its own, and the pinch arrives without it.
  #[cfg(windows)]
  for window in &mut context.config_mut().app.windows {
    window.zoom_hotkeys_enabled = true;
  }
  let app = tauri::Builder::default();
  #[cfg(target_os = "macos")]
  let app = app.menu(mac_menu::build).on_menu_event(mac_menu::chosen);
  #[cfg(windows)]
  let app = app.plugin(writing_menu::init());
  app
    // Project files on disk, open and save dialogs, and showing the folder in the file manager.
    .plugin(tauri_plugin_fs::init())
    .plugin(tauri_plugin_dialog::init())
    .plugin(tauri_plugin_opener::init())
    // Lets Paste in Skaldry's right-click menus read text from the clipboard.
    .plugin(tauri_plugin_clipboard_manager::init())
    // Remembers folders you opened so Skaldry can reopen them next launch. Must follow the fs plugin.
    .plugin(tauri_plugin_persisted_scope::init())
    .manage(keepers::Keepers::default())
    .invoke_handler(tauri::generate_handler![keepers::keeper, keepers::step_down])
    .setup(|app| {
      if cfg!(debug_assertions) {
        app.handle().plugin(
          tauri_plugin_log::Builder::default()
            .level(log::LevelFilter::Info)
            .build(),
        )?;
      }
      Ok(())
    })
    .run(context)
    .expect("error while running Skaldry");
}
