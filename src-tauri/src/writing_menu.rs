// The menu that opens on a right-click in longer writing is the web view's own, because its spelling suggestions
// come from there. This takes out what belongs to a browser. An item it doesn't know stays, so a suggestion is
// never lost to a new version of WebView2.
#[cfg(windows)]
use tauri::{
  Runtime,
  plugin::{Builder, TauriPlugin},
};
#[cfg(windows)]
use webview2_com::{
  ContextMenuRequestedEventHandler, Microsoft::Web::WebView2::Win32::*, take_pwstr,
};
#[cfg(windows)]
use windows_core::{Interface, PWSTR};

// WebView2 names an item after its English label, whatever language Windows is in.
const BROWSER_ITEMS: [&str; 16] = [
  "back",
  "emoji",
  "forward",
  "inspect",
  "inspectElement",
  "moreTools",
  "other",
  "print",
  "refresh",
  "reload",
  "saveAs",
  "share",
  "viewPageSource",
  "webCapture",
  "webSelect",
  "writingDirection",
];

enum Item {
  Line,
  Named(String),
}

// The places of the items to take out, last first, along with the lines that would then stand at an end of the
// menu or next to another line.
fn to_remove(items: &[Item]) -> Vec<usize> {
  let mut gone = Vec::new();
  let mut line = None;
  let mut above = false;
  for (i, item) in items.iter().enumerate() {
    match item {
      Item::Line if !above || line.is_some() => gone.push(i),
      Item::Line => line = Some(i),
      Item::Named(name) if BROWSER_ITEMS.iter().any(|b| b.eq_ignore_ascii_case(name)) => {
        gone.push(i)
      }
      Item::Named(_) => {
        above = true;
        line = None;
      }
    }
  }
  gone.extend(line);
  gone.sort_unstable_by(|a, b| b.cmp(a));
  gone
}

// Runs for the main window and for every window opened later.
#[cfg(windows)]
pub fn init<R: Runtime>() -> TauriPlugin<R> {
  Builder::new("writing-menu")
    .on_webview_ready(|webview| {
      // Without this the menu shows all of its items, which is no reason to stop a window from opening.
      let _ = webview.with_webview(|view| {
        if let Err(e) = unsafe { trim(&view.controller()) } {
          log::warn!("The writing menu keeps its browser items: {e}");
        }
      });
    })
    .build()
}

#[cfg(windows)]
unsafe fn trim(controller: &ICoreWebView2Controller) -> windows_core::Result<()> {
  let view = unsafe { controller.CoreWebView2()?.cast::<ICoreWebView2_11>()? };
  let on_menu = ContextMenuRequestedEventHandler::create(Box::new(|_, args| match args {
    Some(args) => unsafe { take_out(&args.MenuItems()?) },
    None => Ok(()),
  }));
  // Goes with the window, so there is no need to keep the token.
  let mut token = 0;
  unsafe { view.add_ContextMenuRequested(&on_menu, &mut token) }
}

#[cfg(windows)]
unsafe fn take_out(menu: &ICoreWebView2ContextMenuItemCollection) -> windows_core::Result<()> {
  let mut count = 0;
  unsafe { menu.Count(&mut count)? };
  let items = (0..count)
    .map(|i| unsafe { read(&menu.GetValueAtIndex(i)?) })
    .collect::<windows_core::Result<Vec<_>>>()?;
  for i in to_remove(&items) {
    unsafe { menu.RemoveValueAtIndex(i as u32)? };
  }
  Ok(())
}

#[cfg(windows)]
unsafe fn read(item: &ICoreWebView2ContextMenuItem) -> windows_core::Result<Item> {
  let mut kind = COREWEBVIEW2_CONTEXT_MENU_ITEM_KIND::default();
  let mut name = PWSTR::null();
  unsafe {
    item.Kind(&mut kind)?;
    if kind == COREWEBVIEW2_CONTEXT_MENU_ITEM_KIND_SEPARATOR {
      return Ok(Item::Line);
    }
    item.Name(&mut name)?;
  }
  Ok(Item::Named(take_pwstr(name)))
}

#[cfg(test)]
mod tests {
  use super::*;

  // What is left of a menu, with '-' for a line.
  fn left(menu: &str) -> String {
    let mut names: Vec<_> = menu.split(' ').collect();
    let items: Vec<_> = names
      .iter()
      .map(|n| {
        if *n == "-" {
          Item::Line
        } else {
          Item::Named(n.to_string())
        }
      })
      .collect();
    for i in to_remove(&items) {
      names.remove(i);
    }
    names.join(" ")
  }

  #[test]
  fn takes_out_what_belongs_to_a_browser() {
    let menu = "emoji - undo - cut copy paste pasteAsPlainText selectAll - writingDirection - moreTools - inspect";
    assert_eq!(
      left(menu),
      "undo - cut copy paste pasteAsPlainText selectAll"
    );
  }

  #[test]
  fn keeps_the_spelling_suggestions_and_anything_unknown() {
    let menu = "spellCheck spellCheck - addToDictionary - emoji - cut copy - - somethingNew - InspectElement";
    assert_eq!(
      left(menu),
      "spellCheck spellCheck - addToDictionary - cut copy - somethingNew"
    );
    assert_eq!(left("cut copy paste"), "cut copy paste");
    assert_eq!(left("- emoji -"), "");
  }
}
