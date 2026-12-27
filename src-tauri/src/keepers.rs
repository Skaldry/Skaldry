// Which window reads and writes the files of each open project. With several windows on one project, only its
// keeper touches the files, and the others go through it (src/shared-store.js). The choice is made here, in the
// one place all windows share, so two of them can never both be told that they are the keeper.
use std::collections::HashMap;
use std::sync::Mutex;
use tauri::{Manager, State, WebviewWindow};

// Project folder to window label.
#[derive(Default)]
pub struct Keepers(Mutex<HashMap<String, String>>);

// The keeper of a project: the window already chosen, or the one asking if there is none. A keeper whose window
// is gone, or that is named in `silent` because it no longer answers, is replaced by the one asking.
#[tauri::command]
pub fn keeper(root: String, silent: Option<String>, window: WebviewWindow, keepers: State<Keepers>) -> String {
  let app = window.app_handle();
  let me = window.label();
  let mut chosen = keepers.0.lock().unwrap_or_else(|e| e.into_inner());
  chosen.retain(|folder, label| {
    app.get_webview_window(label).is_some()
      // A window shows one project at a time.
      && (folder == &root || label != me)
      && (folder != &root || Some(&*label) != silent.as_ref())
  });
  chosen.entry(root).or_insert_with(|| me.to_string()).clone()
}

// Called by a window that is closing or changing projects, after its last save.
#[tauri::command]
pub fn step_down(window: WebviewWindow, keepers: State<Keepers>) {
  let mut chosen = keepers.0.lock().unwrap_or_else(|e| e.into_inner());
  chosen.retain(|_, label| label != window.label());
}
