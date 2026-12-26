// The menu bar at the top of a Mac's screen. Tauri puts a standard one there, but three of its items go
// around Skaldry: Quit ends the app without closing its windows, which skips the last save, and Undo and
// Redo use the web view's own history, which doesn't know Skaldry's. Those three are Skaldry's own here,
// and the rest is the same as the standard menu bar.
use tauri::menu::{
  AboutMetadata, HELP_SUBMENU_ID, Menu, MenuBuilder, MenuEvent, MenuItem, SubmenuBuilder, WINDOW_SUBMENU_ID,
};
use tauri::{AppHandle, Manager, Runtime};

const QUIT: &str = "quit";
const UNDO: &str = "undo";
const REDO: &str = "redo";

pub fn build<R: Runtime>(app: &AppHandle<R>) -> tauri::Result<Menu<R>> {
  let own = |id: &str, text: &str, keys: &str| MenuItem::with_id(app, id, text, true, Some(keys));
  let info = app.package_info();
  let about = AboutMetadata {
    name: Some(info.name.clone()),
    version: Some(info.version.to_string()),
    ..Default::default()
  };
  MenuBuilder::new(app)
    .items(&[
      &SubmenuBuilder::new(app, "Skaldry")
        .about(Some(about))
        .separator()
        .services()
        .separator()
        .hide()
        .hide_others()
        .separator()
        .item(&own(QUIT, "Quit Skaldry", "CmdOrCtrl+Q")?)
        .build()?,
      &SubmenuBuilder::new(app, "File").close_window().build()?,
      &SubmenuBuilder::new(app, "Edit")
        .item(&own(UNDO, "Undo", "CmdOrCtrl+Z")?)
        .item(&own(REDO, "Redo", "CmdOrCtrl+Shift+Z")?)
        .separator()
        .cut()
        .copy()
        .paste()
        .select_all()
        .build()?,
      &SubmenuBuilder::new(app, "View").fullscreen().build()?,
      &SubmenuBuilder::with_id(app, WINDOW_SUBMENU_ID, "Window")
        .minimize()
        .maximize()
        .separator()
        .close_window()
        .build()?,
      &SubmenuBuilder::with_id(app, HELP_SUBMENU_ID, "Help").build()?,
    ])
    .build()
}

pub fn chosen<R: Runtime>(app: &AppHandle<R>, event: MenuEvent) {
  let windows = app.webview_windows();
  match event.id().as_ref() {
    // Each window saves and then closes itself, as with its red button. The app ends with the last one,
    // so a window that couldn't save and was kept open keeps Skaldry running.
    QUIT if windows.is_empty() => app.exit(0),
    QUIT => windows.values().for_each(|w| {
      let _ = w.close();
    }),
    // The keys for these reach the page first, so this runs when they are picked with the mouse.
    way @ (UNDO | REDO) => {
      if let Some(w) = windows.values().find(|w| w.is_focused().unwrap_or(false)) {
        let _ = w.eval(format!("undoRedo('{way}')"));
      }
    }
    _ => {}
  }
}
